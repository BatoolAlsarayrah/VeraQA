import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { getDb } from '@/mocks/db';
import { mockServer, server } from '@/mocks/server';

mockServer();

const ECOM = 'e-commerce-portal-v2';

function visit(projectId = ECOM) {
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${projectId}/members`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup() };
}

const row = (name: string) =>
  within(screen.getByRole('table', { name: 'Members' }))
    .getByRole('rowheader', { name: new RegExp(name) })
    .closest('tr') as HTMLElement;

describe('Members', () => {
  it('lists each person with their role, what they have now and their status', async () => {
    visit();

    const table = await screen.findByRole('table', { name: 'Members' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Person', 'Role', 'Completed / total', 'Status']);
    expect(row('Maria Ayman')).toHaveTextContent('maria.ayman@shop-team.com');
    expect(row('Maria Ayman')).toHaveTextContent('Project manager');
    expect(row('Batool Mahmoud')).toHaveTextContent(/\d+ of \d+ items completed/);
    expect(row('Qays Kaled')).toHaveTextContent(/\d+ of \d+ defects fixed/);
    expect(row('Lina Saeed')).toHaveTextContent('Active');
  });

  it('invites people and lists them as invited', async () => {
    const { user } = visit();

    await screen.findByRole('table', { name: 'Members' });
    await user.click(screen.getByRole('button', { name: 'Invite people' }));
    await user.type(screen.getByLabelText('Email addresses'), 'sami.odeh@shop-team.com');
    await user.selectOptions(screen.getByLabelText('Role'), 'developer');
    await user.click(screen.getByRole('button', { name: 'Send invites' }));

    expect(await screen.findByText('Invite sent to sami.odeh@shop-team.com')).toBeInTheDocument();
    const invited = await screen.findByRole('rowheader', { name: /sami\.odeh@shop-team\.com/ });
    expect(invited.closest('tr')).toHaveTextContent('DeveloperNot yet joinedInvited · awaiting response');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers to try again when the list doesn’t load', async () => {
    server.use(
      http.get('*/api/projects/:projectId/members', () =>
        HttpResponse.json({ error: { code: 'server', message: 'Down' } }, { status: 500 }),
      ),
    );
    visit();

    expect(
      await screen.findByText('Members couldn’t load. Check your connection, then try again.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('lets a QA engineer see project members without management controls', async () => {
    const { router } = visit('clinic-booking-app');

    await screen.findByRole('heading', { name: 'Members' });
    expect(router.state.location.pathname).toBe('/projects/clinic-booking-app/members');
    expect(screen.queryByRole('button', { name: 'Invite people' })).not.toBeInTheDocument();
  });

  it('changes a role only for people whose role can change', async () => {
    visit();

    await screen.findByRole('table', { name: 'Members' });
    expect(within(row('Maria Ayman')).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(row('Batool Hani')).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(row('Batool Hani')).getByText('QA lead')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Role for Qays Kaled' })).toHaveValue('developer');
    expect(screen.getByRole('combobox', { name: 'Role for Batool Mahmoud' })).toHaveValue(
      'qa-engineer',
    );
  });

  it('asks before changing a role, then saves it', async () => {
    const { user } = visit();
    const open = getDb().defects.filter(
      (defect) =>
        defect.projectId === ECOM &&
        defect.assigneeId === 'qays-kaled' &&
        !['fixed', 'retest', 'closed', 'invalid'].includes(defect.status),
    ).length;

    const select = await screen.findByRole('combobox', { name: 'Role for Qays Kaled' });
    await user.selectOptions(select, 'qa-engineer');

    const dialog = screen.getByRole('dialog', { name: 'Make Qays Kaled a QA engineer?' });
    expect(dialog).toHaveTextContent(
      'QA engineers review and approve requirements, scenarios and test cases, run tests, report defects and use AI to draft defect reports. AI analysis and scenario or test-case generation are limited to QA leads and project managers.',
    );
    expect(dialog).toHaveTextContent(
      `Their ${String(open)} open defect${open === 1 ? '' : 's'} ${open === 1 ? 'stays' : 'stay'} assigned to them.`,
    );
    expect(select).toHaveValue('developer');

    await user.click(within(dialog).getByRole('button', { name: 'Change role' }));

    expect(await screen.findByText('Qays Kaled is now a QA engineer')).toBeInTheDocument();
    await waitFor(() => expect(select).toHaveValue('qa-engineer'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(select).toHaveFocus();
    expect(
      getDb().memberships.find(
        (entry) => entry.projectId === ECOM && entry.personId === 'qays-kaled',
      )?.role,
    ).toBe('qa-engineer');
  });

  it('keeps the role when the change is cancelled', async () => {
    const { user } = visit();

    const select = await screen.findByRole('combobox', { name: 'Role for Lina Saeed' });
    await user.selectOptions(select, 'qa-lead');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(select).toHaveValue('developer');
    expect(
      getDb().memberships.find(
        (entry) => entry.projectId === ECOM && entry.personId === 'lina-saeed',
      )?.role,
    ).toBe('developer');
  });

  it('shows the server’s reason when a role change is refused', async () => {
    server.use(
      http.patch('*/api/projects/:projectId/members/:memberId', () =>
        HttpResponse.json(
          { error: { code: 'validation', message: 'Lina Saeed left the project.' } },
          { status: 422 },
        ),
      ),
    );
    const { user } = visit();

    const select = await screen.findByRole('combobox', { name: 'Role for Lina Saeed' });
    await user.selectOptions(select, 'qa-lead');
    await user.click(screen.getByRole('button', { name: 'Change role' }));

    expect(await screen.findByText('Lina Saeed left the project.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Make Lina Saeed a QA lead?' })).toBeInTheDocument();
    expect(select).toHaveValue('developer');
  });
});
