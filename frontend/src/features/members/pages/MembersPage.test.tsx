import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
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
    ).toEqual(['Person', 'Role', 'Assigned now', 'Status']);
    expect(row('Maria Ayman')).toHaveTextContent('maria.ayman@shop-team.com');
    expect(row('Maria Ayman')).toHaveTextContent('Project manager');
    expect(row('Batool Mahmoud')).toHaveTextContent(/QA engineer\d+ items?, \d+ done/);
    expect(row('Qays Kaled')).toHaveTextContent(/Developer\d+ defects?, \d+ fixed/);
    expect(row('Lina Saeed')).toHaveTextContent('Active');
    expect(screen.getByText(/Who’s on E-Commerce Portal v2/)).toBeInTheDocument();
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
    expect(invited.closest('tr')).toHaveTextContent('DeveloperHasn’t joined yetInvited');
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

  it('sends someone who can’t manage the project to their home', async () => {
    const { router } = visit('clinic-booking-app');

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/projects/clinic-booking-app/dashboard'),
    );
    expect(screen.queryByRole('heading', { name: 'Members' })).not.toBeInTheDocument();
  });
});
