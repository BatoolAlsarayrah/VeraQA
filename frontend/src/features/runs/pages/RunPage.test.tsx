import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';

mockServer();

const ECOM = 'e-commerce-portal-v2';
const CLINIC = 'clinic-booking-app';

function visit(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const tests = (run: number) => screen.findByRole('region', { name: `Tests in Run ${String(run)}` });
const rows = async (run: number) => within(await tests(run)).getAllByRole('listitem');
const shows = (run: number, count: number) =>
  waitFor(async () => {
    expect(await rows(run)).toHaveLength(count);
  });

describe('Test runs', () => {
  it('opens the current run: the active one with the most tests', async () => {
    visit(`/projects/${ECOM}/runs`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Run 12 · Sprint 4 regression' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^34 approved test cases on Staging, Chrome 130\./),
    ).toBeInTheDocument();
    await shows(12, 34);
  });

  it('opens the newest run when none is active', async () => {
    for (const run of getDb().runs) if (run.projectId === ECOM) run.status = 'closed';
    visit(`/projects/${ECOM}/runs`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Run 13 · Sprint 4 retest' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: '0 passed, 0 failed, 0 blocked, 3 not run' }),
    ).toBeVisible();
  });

  it('shows a run’s results, who blocked a test, and what to do next', async () => {
    visit(`/projects/${ECOM}/runs/12`);

    const list = await tests(12);
    expect(within(list).getAllByRole('listitem')).toHaveLength(34);
    expect(
      screen.getByRole('img', { name: '18 passed, 3 failed, 1 blocked, 12 not run' }),
    ).toBeVisible();

    const blocked = within(list).getByText('TC-040').closest('li') as HTMLElement;
    expect(blocked).toHaveTextContent('Blocked');
    expect(blocked).toHaveTextContent('by BUG-003');
    expect(within(blocked).getByRole('link', { name: 'Open result TC-040' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/runs/12/TC-040`,
    );
    expect(within(list).getByRole('link', { name: 'Run test TC-032' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/runs/12/TC-032`,
    );
  });

  it('filters by result and person, and keeps the filters in the URL', async () => {
    const user = userEvent.setup();
    const router = visit(`/projects/${ECOM}/runs/12`);
    await tests(12);

    await user.click(screen.getByRole('radio', { name: 'Failed or blocked 4' }));
    await shows(12, 4);
    await waitFor(() => {
      expect(router.state.location.search).toBe('?result=failed');
    });

    await user.selectOptions(screen.getByLabelText('Assigned to'), 'Batool Hani (you)');
    await shows(12, 1);
    expect(router.state.location.search).toBe('?result=failed&who=batool-hani');

    await user.click(screen.getByRole('radio', { name: 'Passed 18' }));
    await shows(12, 10);

    await user.selectOptions(screen.getByLabelText('Assigned to'), 'Everyone');
    await waitFor(() => {
      expect(router.state.location.search).toBe('?result=passed');
    });
    await user.click(screen.getByRole('radio', { name: 'Not run 12' }));
    await shows(12, 12);
  });

  it('starts someone with manage on Everyone', async () => {
    visit(`/projects/${ECOM}/runs/12`);
    await shows(12, 34);

    expect(screen.getByLabelText('Assigned to')).toHaveDisplayValue('Everyone');
  });

  it('starts a QA engineer on their own tests, and Everyone stays in the URL', async () => {
    const user = userEvent.setup();
    const router = visit(`/projects/${CLINIC}/runs/3`);
    const entries = getDb().entries.filter(
      (entry) => entry.projectId === CLINIC && entry.run === 3,
    );
    const mine = entries.filter((entry) => entry.assigneeId === 'batool-hani').length;
    expect(mine).toBeGreaterThan(0);
    expect(mine).toBeLessThan(entries.length);

    await shows(3, mine);
    const who = screen.getByLabelText('Assigned to');
    expect(who).toHaveDisplayValue('Batool Hani (you)');
    expect(router.state.location.search).toBe('');

    await user.selectOptions(who, 'Everyone');
    await shows(3, entries.length);
    expect(router.state.location.search).toBe('?who=everyone');

    await user.selectOptions(who, 'Batool Hani (you)');
    await shows(3, mine);
    expect(router.state.location.search).toBe('');
  });

  it('says when no test matches and clears the filters', async () => {
    const user = userEvent.setup();
    visit(`/projects/${ECOM}/runs/13?result=passed`);

    expect(await screen.findByText('No test cases match these filters')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await shows(13, 3);
  });

  it('switches runs, and a closed run has results but nothing to run', async () => {
    const user = userEvent.setup();
    const router = visit(`/projects/${ECOM}/runs/12`);
    await tests(12);

    const other = screen.getByLabelText('Other runs');
    expect(
      within(other).getByRole('option', { name: 'Run 9 · Sprint 1 regression (closed)' }),
    ).toBeInTheDocument();
    await user.selectOptions(other, 'Run 11 · Sprint 3 regression (closed)');

    expect(router.state.location.pathname).toBe(`/projects/${ECOM}/runs/11`);
    const list = await tests(11);
    expect(screen.getByText(/closed/, { selector: 'p' })).toBeInTheDocument();
    expect(within(list).queryByRole('link', { name: /^Run test/ })).not.toBeInTheDocument();
    expect(within(list).getAllByRole('link', { name: /^Open result/ }).length).toBeGreaterThan(0);
  });

  it('lets a QA lead start a new run', async () => {
    visit(`/projects/${ECOM}/runs/12`);
    expect(await screen.findByRole('link', { name: 'New test run' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/runs/new`,
    );
  });

  it('shows a QA engineer the run with a test ready to run again', async () => {
    visit(`/projects/${CLINIC}/runs`);

    const list = await tests(3);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Run 3 · Sprint 2 regression',
    );
    expect(screen.queryByRole('link', { name: 'New test run' })).not.toBeInTheDocument();
    const ready = within(list).getByText('TC-009').closest('li') as HTMLElement;
    expect(ready).toHaveTextContent('Ready to run again');
    expect(within(ready).getByRole('link', { name: 'Run again TC-009' })).toBeInTheDocument();
  });

  it('says when a project has no runs yet', async () => {
    getDb().runs = getDb().runs.filter((run) => run.projectId !== ECOM);
    visit(`/projects/${ECOM}/runs`);

    expect(await screen.findByText('No test runs yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'New test run' })).toBeInTheDocument();
  });

  it('says when a run doesn’t exist', async () => {
    visit(`/projects/${ECOM}/runs/99`);
    expect(await screen.findByText('Run 99 doesn’t exist')).toBeInTheDocument();
  });
});
