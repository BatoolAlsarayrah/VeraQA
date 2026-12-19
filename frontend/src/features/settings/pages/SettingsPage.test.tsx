import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { getDb } from '@/mocks/db';
import { mockServer, server } from '@/mocks/server';

mockServer();

const P = '/projects/library-system';

function visit(path: string, as = 'batool-hani') {
  getDb().signedIn = as;
  setCurrentProject(path.split('/')[2] ?? '');
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup() };
}

const details = () => screen.findByRole('region', { name: 'Details' });

describe('Project settings, Details', () => {
  it('shows the name, description and the fixed ID prefixes', async () => {
    visit(`${P}/settings`);
    const section = within(await details());

    expect(await section.findByLabelText('Project name')).toHaveValue('Library system');
    expect(section.getByLabelText(/Description/)).toHaveValue('Course project, solo workspace');
    expect(section.getByLabelText('ID prefixes')).toHaveValue('REQ, SC, TC, BUG');
    expect(section.getByLabelText('ID prefixes')).toHaveAttribute('readonly');
  });

  it('saves a new name and shows it in the sidebar', async () => {
    const { user } = visit(`${P}/settings`);
    const section = within(await details());
    const name = await section.findByLabelText('Project name');

    await user.clear(name);
    await user.type(name, 'Library catalogue');
    await user.click(section.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Project details saved')).toBeInTheDocument();
    expect(getDb().projects.find((project) => project.id === 'library-system')?.name).toBe(
      'Library catalogue',
    );
    await waitFor(() => expect(screen.getAllByText('Library catalogue').length).toBeGreaterThan(0));
  });

  it('asks for a name before saving', async () => {
    const { user } = visit(`${P}/settings`);
    const section = within(await details());

    await user.clear(await section.findByLabelText('Project name'));
    await user.click(section.getByRole('button', { name: 'Save changes' }));

    expect(await section.findByText('Give the project a name.')).toBeInTheDocument();
    expect(getDb().projects.find((project) => project.id === 'library-system')?.name).toBe(
      'Library system',
    );
  });

  it('asks before leaving with unsaved changes', async () => {
    const { user, router } = visit(`${P}/settings`);
    const section = within(await details());

    await user.type(await section.findByLabelText(/Description/), ' for the library');
    await user.click(screen.getAllByRole('link', { name: /Reports/ })[0]!);

    const dialog = await screen.findByRole('dialog', {
      name: 'Discard your changes to the project details?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`${P}/reports`));
  });
});

const library = () => getDb().projects.find((project) => project.id === 'library-system')!;

describe('Project settings, Review rules and AI analysis', () => {
  it('saves a rule as soon as it’s switched', async () => {
    const { user } = visit(`${P}/settings`);
    const rule = await screen.findByRole('switch', { name: 'QA engineers can report defects' });

    expect(rule).toHaveAccessibleDescription(
      'Turn off so only QA leads and project managers can report defects.',
    );
    await user.click(rule);

    expect(rule).not.toBeChecked();
    expect(
      await screen.findByText('QA engineers can report defects turned off'),
    ).toBeInTheDocument();
    expect(library().settings.rules).toMatchObject({
      engineersReportDefects: false,
      bulkApproval: true,
    });
  });

  it('keeps the three product rules locked on', async () => {
    const { user } = visit(`${P}/settings`);
    const section = within(await screen.findByRole('region', { name: 'Review rules' }));

    for (const name of [
      'AI output stays a draft until approved',
      'Ask for a reason when rejecting',
      'Retest before closing a defect',
    ]) {
      const rule = await section.findByRole('switch', { name });
      await user.click(rule);
      expect(rule).toBeChecked();
      expect(rule).toHaveAttribute('aria-disabled', 'true');
    }
    expect(section.getAllByText('Always on')).toHaveLength(3);
    expect(library().settings.rules.rejectReason).toBe(true);
  });

  it('saves the AI checks and the language of suggestions', async () => {
    const { user } = visit(`${P}/settings`);
    const section = within(await screen.findByRole('region', { name: 'AI analysis' }));

    await user.click(await section.findByRole('switch', { name: 'Flag vague wording' }));
    expect(await screen.findByText('Flag vague wording turned off')).toBeInTheDocument();
    await user.selectOptions(section.getByLabelText('Language of suggestions'), 'ar');
    expect(await screen.findByText('Suggestions now in Arabic')).toBeInTheDocument();

    expect(library().settings.ai).toMatchObject({ flagVague: false, flagMissing: true });
    expect(library().settings.language).toBe('ar');
  });

  it('switches back and shows the server’s reason when a change is refused', async () => {
    server.use(
      http.patch('*/api/projects/:projectId/settings', () =>
        HttpResponse.json(
          {
            error: {
              code: 'forbidden',
              message: 'Only a QA lead or the project manager can change this.',
            },
          },
          { status: 403 },
        ),
      ),
    );
    const { user } = visit(`${P}/settings`);
    const rule = await screen.findByRole('switch', { name: 'Allow bulk approval' });

    await user.click(rule);

    expect(
      await screen.findByText('Only a QA lead or the project manager can change this.'),
    ).toBeInTheDocument();
    expect(rule).toBeChecked();
    expect(library().settings.rules.bulkApproval).toBe(true);
  });

  it('takes Approve all away as soon as bulk approval is switched off', async () => {
    const ecom = '/projects/e-commerce-portal-v2';
    const { user, router } = visit(`${ecom}/scenarios`);
    expect(await screen.findByRole('button', { name: /Approve all pending/ })).toBeInTheDocument();

    await router.navigate(`${ecom}/settings`);
    await user.click(await screen.findByRole('switch', { name: 'Allow bulk approval' }));
    expect(await screen.findByText('Allow bulk approval turned off')).toBeInTheDocument();
    await router.navigate(`${ecom}/scenarios`);

    expect((await screen.findAllByText(/^SC-0\d\d$/)).length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /Approve all pending/ })).not.toBeInTheDocument(),
    );
  });
});
