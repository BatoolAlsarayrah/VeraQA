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
import { focusedTitle } from '@/test/focus';

mockServer();

const ECOM = 'e-commerce-portal-v2';
const CLINIC = 'clinic-booking-app';

function visit(projectId = ECOM) {
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${projectId}/runs/new`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const approved = () =>
  getDb().testCases.filter((item) => item.projectId === ECOM && item.status === 'approved');
const group = (name: RegExp) => screen.findByRole('region', { name });
const box = (id: string) => screen.getByRole('checkbox', { name: new RegExp(`^${id} `) });

describe('New test run', () => {
  it('lists approved test cases by scenario, with where the run happens', async () => {
    visit();

    const sc7 = await group(/^SC-007 /);
    expect(within(sc7).getAllByRole('listitem').length).toBeGreaterThan(0);
    expect(screen.getByText(`0 of ${String(approved().length)} selected`)).toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Environment'))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Staging, Chrome 130', 'Staging, Firefox 132']);
    expect(screen.getByRole('button', { name: 'Start run' })).toBeInTheDocument();
  });

  it('selects a whole scenario, assigns the selection and starts the run', async () => {
    const user = userEvent.setup();
    const router = visit();

    const sc7 = await group(/^SC-007 /);
    const all = within(sc7).getByRole('checkbox', { name: 'Select every test case in SC-007' });
    const count = within(sc7).getAllByRole('listitem').length;

    await user.click(box('TC-031'));
    expect(all).toHaveProperty('indeterminate', true);
    await user.click(all);
    expect(all).toBeChecked();
    expect(all).toHaveProperty('indeterminate', false);
    expect(
      screen.getByText(`${String(count)} of ${String(approved().length)} selected`),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Assign selected to'), 'Batool Hani');
    expect(screen.getByRole('combobox', { name: 'Who runs TC-031' })).toHaveValue('batool-hani');
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Who runs TC-032' }),
      'Unassigned',
    );

    await user.type(screen.getByLabelText('Run name'), 'Sprint 5 lockout');
    await user.selectOptions(screen.getByLabelText('Environment'), 'Staging, Firefox 132');
    await user.click(screen.getByRole('button', { name: `Start run with ${String(count)} tests` }));

    expect(await screen.findByText('Run 14 · Sprint 5 lockout started')).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/projects/${ECOM}/runs/14`);
    });
    await waitFor(() => expect(focusedTitle()).toBe('Run 14 · Sprint 5 lockout'));
    const run = getDb().runs.find((item) => item.projectId === ECOM && item.number === 14);
    expect(run?.environment).toBe('Staging, Firefox 132');
    const entries = getDb().entries.filter((item) => item.projectId === ECOM && item.run === 14);
    expect(entries).toHaveLength(count);
    expect(entries.find((item) => item.testCaseId === 'TC-031')?.assigneeId).toBe('batool-hani');
    expect(entries.find((item) => item.testCaseId === 'TC-032')?.assigneeId).toBeNull();
  });

  it('asks for a name and at least one test case', async () => {
    const user = userEvent.setup();
    visit();
    await group(/^SC-007 /);

    await user.click(screen.getByRole('button', { name: 'Start run' }));
    expect(await screen.findByText('Give the run a name.')).toBeInTheDocument();
    expect(screen.getByText('Choose at least one test case.')).toHaveAttribute('role', 'alert');

    await user.click(box('TC-031'));
    await waitFor(() => {
      expect(screen.queryByText('Choose at least one test case.')).not.toBeInTheDocument();
    });
  });

  it('shows the server’s problem on the test case it’s about', async () => {
    const user = userEvent.setup();
    const problem = 'Batool Hani can’t run tests in this project.';
    server.use(
      http.post('*/projects/:projectId/runs', () =>
        HttpResponse.json(
          {
            error: {
              code: 'validation',
              message: 'Check the highlighted fields.',
              fields: { 'entries.0.assigneeId': problem },
            },
          },
          { status: 422 },
        ),
      ),
    );
    visit();
    await group(/^SC-007 /);

    await user.type(screen.getByLabelText('Run name'), 'Retest');
    await user.click(box('TC-031'));
    await user.click(screen.getByRole('button', { name: 'Start run with 1 test' }));

    expect(await screen.findByText(problem)).toBeInTheDocument();
    expect(box('TC-031')).toHaveAccessibleDescription(problem);
  });

  it('filters by last result and search, and clears them', async () => {
    const user = userEvent.setup();
    visit();
    await group(/^SC-007 /);

    await user.click(screen.getByRole('radio', { name: /^Failed or blocked/ }));
    expect(screen.queryByRole('checkbox', { name: /^TC-001 / })).not.toBeInTheDocument();
    expect(box('TC-031')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: 'Search test cases' }), 'zzz');
    expect(await screen.findByText('No test cases match')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(box('TC-001')).toBeInTheDocument();
  });

  it('asks before throwing away a half-made run', async () => {
    const user = userEvent.setup();
    const router = visit();
    await group(/^SC-007 /);

    await user.type(screen.getByLabelText('Run name'), 'Retest');
    await user.click(screen.getByRole('link', { name: 'Cancel' }));
    const dialog = await screen.findByRole('dialog', { name: 'Discard this new run?' });
    await user.click(within(dialog).getByRole('button', { name: 'Discard' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/projects/${ECOM}/runs`);
    });
  });

  it('sends a QA engineer to their home instead', async () => {
    const router = visit(CLINIC);
    await waitFor(() => {
      expect(router.state.location.pathname).not.toBe(`/projects/${CLINIC}/runs/new`);
    });
  });

  it('says when there’s nothing approved to run', async () => {
    for (const item of getDb().testCases)
      if (item.projectId === ECOM) item.status = 'pending-review';
    visit();
    expect(await screen.findByText('No approved test cases yet')).toBeInTheDocument();
  });
});
