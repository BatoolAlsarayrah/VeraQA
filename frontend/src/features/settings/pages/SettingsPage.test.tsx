import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
  it('shows the name, description and editable ID prefixes', async () => {
    visit(`${P}/settings`);
    const section = within(await details());

    expect(await section.findByLabelText('Project name')).toHaveValue('Library system');
    expect(section.getByLabelText(/Description/)).toHaveValue('Course project, solo workspace');
    expect(section.getByLabelText('ID prefixes')).toHaveValue('REQ, SC, TC, BUG');
    expect(section.getByLabelText('ID prefixes')).not.toHaveAttribute('readonly');
  });

  it('saves a project-specific prefix with the project details', async () => {
    const { user } = visit(`${P}/settings`);
    const section = within(await details());
    const prefixes = await section.findByLabelText('ID prefixes');

    await user.clear(prefixes);
    await user.type(prefixes, 'LIB, REQ, SC, TC, BUG');
    await user.click(section.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Project details saved')).toBeInTheDocument();
    expect(library().settings.projectPrefix).toBe('LIB');
    expect(section.getByLabelText('ID prefixes')).toHaveValue('LIB, REQ, SC, TC, BUG');
  });

  it('saves a new name and target date and shows the name in the sidebar', async () => {
    const { user } = visit(`${P}/settings`);
    const section = within(await details());
    const name = await section.findByLabelText('Project name');

    await user.clear(name);
    await user.type(name, 'Library catalogue');
    fireEvent.change(section.getByLabelText(/Target date/), { target: { value: '2027-02-18' } });
    await user.click(section.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Project details saved')).toBeInTheDocument();
    expect(getDb().projects.find((project) => project.id === 'library-system')?.name).toBe(
      'Library catalogue',
    );
    expect(
      getDb().projects.find((project) => project.id === 'library-system')?.settings.targetDate,
    ).toBe('2027-02-18');
    await waitFor(() => expect(screen.getAllByText('Library catalogue').length).toBeGreaterThan(0));
  });

  it('clears a target date by saving null', async () => {
    const projectPath = '/projects/e-commerce-portal-v2';
    const { user } = visit(`${projectPath}/settings`);
    const section = within(await details());
    const targetDate = await section.findByLabelText(/Target date/);

    expect(targetDate).not.toHaveValue('');
    fireEvent.change(targetDate, { target: { value: '' } });
    await user.click(section.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(
        getDb().projects.find((project) => project.id === 'e-commerce-portal-v2')?.settings
          .targetDate,
      ).toBeNull();
    });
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
      name: 'Discard your changes to Project settings?',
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

  it('shows the three product rules as always on', async () => {
    visit(`${P}/settings`);
    const section = within(await screen.findByRole('region', { name: 'Review rules' }));

    for (const name of [
      'AI output stays a draft until approved',
      'Ask for a reason when rejecting',
      'Retest before closing a defect',
    ]) expect(section.getByText(name)).toBeInTheDocument();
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

describe('Project settings, Environments', () => {
  const ecom = '/projects/e-commerce-portal-v2';
  const stored = () =>
    getDb().projects.find((project) => project.id === 'e-commerce-portal-v2')?.settings
      .environments;
  const section = async () => within(await screen.findByRole('region', { name: 'Environments' }));

  it('adds, renames and removes environments, and New test run offers the new list', async () => {
    const { user, router } = visit(`${ecom}/settings`);
    const list = await section();

    expect(await list.findByLabelText('Environment 1')).toHaveValue('Staging, Chrome 130');
    await user.clear(list.getByLabelText('Environment 2'));
    await user.type(list.getByLabelText('Environment 2'), 'Staging, Firefox 133');
    await user.click(list.getByRole('button', { name: 'Add environment' }));
    expect(list.getByLabelText('Environment 3')).toHaveFocus();
    await user.type(list.getByLabelText('Environment 3'), 'Staging, Safari 18');
    await user.click(list.getByRole('button', { name: 'Remove environment 1' }));
    expect(list.getByLabelText('Environment 1')).toHaveFocus();
    await user.click(list.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Environments saved')).toBeInTheDocument();
    expect(stored()).toEqual(['Staging, Firefox 133', 'Staging, Safari 18']);
    expect(getDb().runs.find((run) => run.projectId === 'e-commerce-portal-v2')?.environment).toBe(
      'Staging, Chrome 130',
    );

    await router.navigate(`${ecom}/runs/new`);
    const select = await screen.findByLabelText('Environment');
    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Staging, Firefox 133', 'Staging, Safari 18']);
  });

  it('keeps at least one environment', async () => {
    const { user } = visit(`${ecom}/settings`);
    const list = await section();

    await user.click(await list.findByRole('button', { name: 'Remove environment 2' }));

    expect(list.getByLabelText('Environment 1')).toHaveFocus();
    expect(list.queryByRole('button', { name: /^Remove environment/ })).not.toBeInTheDocument();
  });

  it('asks for a name and refuses the same environment twice', async () => {
    const { user } = visit(`${ecom}/settings`);
    const list = await section();

    await user.click(await list.findByRole('button', { name: 'Add environment' }));
    await user.click(list.getByRole('button', { name: 'Save changes' }));
    expect(await list.findByText('Name the environment.')).toBeInTheDocument();
    expect(list.getByLabelText('Environment 3')).toHaveAccessibleDescription(
      'Name the environment.',
    );

    await user.type(list.getByLabelText('Environment 3'), ' staging, chrome 130 ');
    await user.click(list.getByRole('button', { name: 'Save changes' }));
    expect(await list.findByText('That environment is already in the list.')).toBeInTheDocument();
    expect(stored()).toEqual(['Staging, Chrome 130', 'Staging, Firefox 132']);
  });
});
