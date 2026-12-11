import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';

mockServer();

const ECOM = 'e-commerce-portal-v2';
const CLINIC = 'clinic-booking-app';

function screenWidth(wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches:
      query.includes('reduce') || (wide && (query.includes('901px') || query.includes('1101px'))),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => screenWidth(true));

afterEach(() => vi.unstubAllGlobals());

function visit(path = '', project = ECOM) {
  setCurrentProject(project);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${project}/test-cases${path}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const record = (id: string, project = ECOM) =>
  getDb().testCases.find((entry) => entry.projectId === project && entry.id === id);

describe('TestCasesPage', () => {
  it('groups test cases by scenario and opens the one pending review', async () => {
    visit();

    expect(
      await screen.findByText(
        '34 approved, 1 pending review. Approved test cases are ready to run.',
      ),
    ).toBeInTheDocument();
    const list = screen.getByRole('navigation', { name: 'Test cases' });
    const group = within(list).getByRole('region', {
      name: 'SC-011 Choose cash on delivery at checkout',
    });
    expect(within(group).getByRole('link', { name: /TC-045/ })).toHaveAttribute(
      'aria-current',
      'page',
    );

    const panel = await screen.findByRole('region', { name: 'TC-045' });
    const chain = within(panel).getByRole('list', { name: 'Where TC-045 is in the workflow' });
    expect(chain).toHaveTextContent('No run yetWaiting for approval');
    expect(chain).toHaveTextContent('DefectsNone');
    expect(within(panel).getByRole('button', { name: 'Approve test case' })).toBeInTheDocument();
  });

  it('shows a test case along the line to its runs and defects', async () => {
    visit('/TC-031');

    const panel = await screen.findByRole('region', { name: 'TC-031' });
    expect(
      await within(panel).findByRole('heading', {
        name: 'Lock the account after 5 consecutive failed logins',
      }),
    ).toBeInTheDocument();
    expect(within(panel).getByText('Steps and expected results')).toBeInTheDocument();
    expect(
      within(panel).getByRole('link', { name: 'Run 12 · Sprint 4 regression' }),
    ).toBeInTheDocument();
    expect(within(panel).getByText('at step 3')).toBeInTheDocument();
    const db = getDb();
    const ran = db.entries.find(
      (entry) => entry.projectId === ECOM && entry.testCaseId === 'TC-031' && entry.run === 12,
    )?.recordedBy;
    const person = db.people.find((entry) => entry.id === ran);
    const name = `${person?.firstName ?? ''} ${person?.lastName ?? ''}`;
    const history = within(panel).getByRole('heading', { name: 'Run history' }).parentElement;
    expect(history).toHaveTextContent(name);
    expect(within(panel).getByRole('link', { name: 'BUG-007' })).toBeInTheDocument();
    expect(within(panel).getByText(/^Decided by/)).toBeInTheDocument();
    expect(
      within(panel).queryByRole('button', { name: 'Return to review' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the filters through approve, Undo, Skip to and picking a row', async () => {
    for (const id of ['TC-044', 'TC-047']) {
      const entry = record(id);
      if (entry) entry.status = 'pending-review';
    }
    const filters = 'scenario=SC-011&status=pending-review';
    const router = visit(`/TC-045?${filters}`);
    const at = () => `${router.state.location.pathname}${router.state.location.search}`;
    const kept = (id: string) => {
      expect(at()).toBe(`/projects/${ECOM}/test-cases/${id}?${filters}`);
      expect(screen.getByRole('combobox', { name: 'Scenario' })).toHaveValue('SC-011');
      expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('pending-review');
    };

    const first = await screen.findByRole('region', { name: 'TC-045' });
    await userEvent.click(await within(first).findByRole('button', { name: 'Approve test case' }));
    // TC-047 comes next in the whole list, but only SC-011 is shown.
    expect(await screen.findByRole('region', { name: 'TC-044' })).toBeInTheDocument();
    kept('TC-044');

    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('region', { name: 'TC-045' })).toBeInTheDocument();
    await waitFor(() => kept('TC-045'));

    await userEvent.click(
      await within(screen.getByRole('region', { name: 'TC-045' })).findByRole('button', {
        name: 'Skip to TC-044',
      }),
    );
    expect(await screen.findByRole('region', { name: 'TC-044' })).toBeInTheDocument();
    kept('TC-044');

    const list = screen.getByRole('navigation', { name: 'Test cases' });
    await userEvent.click(within(list).getByRole('link', { name: /TC-045/ }));
    expect(await screen.findByRole('region', { name: 'TC-045' })).toBeInTheDocument();
    kept('TC-045');
  });

  it('approves the last pending test case, then says all are decided', async () => {
    visit();

    const panel = await screen.findByRole('region', { name: 'TC-045' });
    await userEvent.click(await within(panel).findByRole('button', { name: 'Approve test case' }));

    expect(await screen.findByText('TC-045 approved')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'All 35 test cases are decided' }),
    ).toBeInTheDocument();
    expect(screen.getByText('All test cases are decided.')).toBeInTheDocument();
    expect(record('TC-045')?.status).toBe('approved');
  });

  it('rejects with a reason, then returns it to review', async () => {
    visit('/TC-045');

    const panel = await screen.findByRole('region', { name: 'TC-045' });
    await userEvent.click(await within(panel).findByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reject TC-045' });
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: 'Reason' }),
      'Covered by TC-044.',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reject test case' }));
    await screen.findByText('TC-045 rejected');

    cleanup();
    visit('/TC-045');
    const rejected = await screen.findByRole('region', { name: 'TC-045' });
    expect(await within(rejected).findByText('Covered by TC-044.')).toBeInTheDocument();
    await userEvent.click(within(rejected).getByRole('button', { name: 'Return to review' }));

    expect(await screen.findByText('TC-045 is back in Pending review.')).toBeInTheDocument();
    expect(record('TC-045')?.status).toBe('pending-review');
  });

  it('approves every pending test case at once', async () => {
    visit();

    await userEvent.click(await screen.findByRole('button', { name: 'Approve all pending' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Approve 1' }));

    expect(await screen.findByText('1 test case approved')).toBeInTheDocument();
    expect(record('TC-045')?.status).toBe('approved');
  });

  it('filters by last result', async () => {
    visit('?result=failed');

    const list = await screen.findByRole('navigation', { name: 'Test cases' });
    const ids = within(list)
      .getAllByRole('link', { name: /TC-\d+/ })
      .map((link) => /TC-\d+/.exec(link.textContent ?? '')?.[0]);
    expect(ids.toSorted()).toEqual(['TC-005', 'TC-031', 'TC-047', 'TC-052']);
  });

  it('leaves the decisions to approvers', async () => {
    visit('', CLINIC);

    const panel = await screen.findByRole('region', { name: /^TC-/ });
    expect(await within(panel).findByText(/to decide\.$/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve all pending' })).not.toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /^Approve/ })).not.toBeInTheDocument();
  });

  it('shows the list, then the test case, on a phone', async () => {
    screenWidth(false);
    const router = visit();

    const list = await screen.findByRole('navigation', { name: 'Test cases' });
    expect(screen.queryByRole('region', { name: /^TC-/ })).not.toBeInTheDocument();
    await userEvent.click(within(list).getByRole('link', { name: /TC-031/ }));

    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/TC-031$/));
    expect(await screen.findByRole('region', { name: 'TC-031' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Test cases' })).not.toBeInTheDocument();
  });

  it('goes back to the filtered list on a phone', async () => {
    screenWidth(false);
    const router = visit('?scenario=SC-007');

    const list = await screen.findByRole('navigation', { name: 'Test cases' });
    await userEvent.click(within(list).getByRole('link', { name: /TC-031/ }));
    expect(await screen.findByRole('region', { name: 'TC-031' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?scenario=SC-007');

    const back = screen
      .getAllByRole('link', { name: 'Test cases' })
      // The phone header's back link, not the top bar's breadcrumb.
      .find((link) => link.parentElement?.tagName === 'HEADER');
    expect(back).toHaveAttribute('href', `/projects/${ECOM}/test-cases?scenario=SC-007`);
    if (back) await userEvent.click(back);
    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/test-cases$/));
    expect(router.state.location.search).toBe('?scenario=SC-007');
  });

  it('adds an approved test case to an active run it isn’t in yet', async () => {
    const db = getDb();
    const inRun13 = new Set(
      db.entries
        .filter((entry) => entry.projectId === ECOM && entry.run === 13)
        .map((entry) => entry.testCaseId),
    );
    const id =
      db.testCases.find(
        (entry) =>
          entry.projectId === ECOM && entry.status === 'approved' && !inRun13.has(entry.id),
      )?.id ?? '';
    visit(`/${id}`);

    const panel = await screen.findByRole('region', { name: id });
    await userEvent.click(await within(panel).findByRole('button', { name: 'Add to test run' }));
    const dialog = await screen.findByRole('dialog', { name: `Add ${id} to a run` });
    expect(within(dialog).getByRole('combobox', { name: 'Test run' })).toHaveDisplayValue(
      'Run 13 · Sprint 4 retest',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add to run' }));

    expect(await screen.findByText(`${id} added to Run 13 · Sprint 4 retest`)).toBeInTheDocument();
    expect(await within(panel).findByRole('link', { name: 'Open Run 13' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/runs/13`,
    );
    expect(
      within(panel).queryByRole('button', { name: 'Add to test run' }),
    ).not.toBeInTheDocument();
    expect(
      db.entries.some(
        (entry) => entry.run === 13 && entry.testCaseId === id && entry.projectId === ECOM,
      ),
    ).toBe(true);
  });

  it('offers to add the newly approved test cases to a run once all are decided', async () => {
    visit();

    const panel = await screen.findByRole('region', { name: 'TC-045' });
    await userEvent.click(await within(panel).findByRole('button', { name: 'Approve test case' }));
    const done = await screen.findByRole('region', { name: 'All 35 test cases are decided' });
    await userEvent.click(await within(done).findByRole('button', { name: 'Add 1 to a run' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add test cases to a run' });
    expect(dialog).toHaveTextContent('1 approved test case isn’t in this run yet.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add 1 to run' }));

    expect(
      await screen.findByText('1 test case added to Run 13 · Sprint 4 retest'),
    ).toBeInTheDocument();
  });

  it('edits a test case and its steps', async () => {
    visit('/TC-045');

    const panel = await screen.findByRole('region', { name: 'TC-045' });
    await userEvent.click(await within(panel).findByRole('button', { name: 'Edit' }));
    const form = await within(panel).findByRole('form', { name: 'Edit TC-045' });
    const title = within(form).getByRole('textbox', { name: 'Title' });
    await userEvent.clear(title);
    await userEvent.type(title, 'Offer cash on delivery at checkout');
    await userEvent.click(within(form).getByRole('button', { name: 'Add a step' }));
    const count = record('TC-045')?.steps.length ?? 0;
    const added = String(count + 1);
    await userEvent.type(
      within(form).getByRole('textbox', { name: `Step ${added}, what to do` }),
      'Check the order email.',
    );
    await userEvent.type(
      within(form).getByRole('textbox', { name: `Step ${added}, expected result` }),
      'It says cash on delivery.',
    );
    await userEvent.click(within(form).getByRole('button', { name: `Move step ${added} up` }));
    await userEvent.click(within(form).getByRole('button', { name: `Remove step ${added}` }));
    await userEvent.click(within(form).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('TC-045 saved')).toBeInTheDocument();
    expect(
      await within(panel).findByRole('heading', { name: 'Offer cash on delivery at checkout' }),
    ).toBeInTheDocument();
    const steps = record('TC-045')?.steps ?? [];
    expect(steps).toHaveLength(count);
    expect(steps.at(-1)).toMatchObject({ n: count, action: 'Check the order email.' });
  });

  it('asks for every step to be filled in, and keeps one step', async () => {
    visit('/TC-045');

    const panel = await screen.findByRole('region', { name: 'TC-045' });
    await userEvent.click(await within(panel).findByRole('button', { name: 'Edit' }));
    const form = await within(panel).findByRole('form', { name: 'Edit TC-045' });
    while (within(form).queryByRole('button', { name: /^Remove step/ })) {
      await userEvent.click(within(form).getAllByRole('button', { name: /^Remove step/ })[0]!);
    }
    await userEvent.clear(within(form).getByRole('textbox', { name: 'Step 1, what to do' }));
    await userEvent.click(within(form).getByRole('button', { name: 'Save changes' }));

    expect(await within(form).findByText('Say what to do in this step.')).toBeInTheDocument();
    expect(within(form).queryByRole('button', { name: /^Remove step/ })).not.toBeInTheDocument();
    expect(record('TC-045')?.steps[0]?.action).toBeTruthy();
  });

  it('sets the priority of an approved test case, which stays approved', async () => {
    visit('/TC-031');

    const panel = await screen.findByRole('region', { name: 'TC-031' });
    await userEvent.click(await within(panel).findByRole('button', { name: 'Edit test case' }));
    await userEvent.selectOptions(
      await within(panel).findByRole('combobox', { name: 'Priority' }),
      'critical',
    );
    await userEvent.click(within(panel).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('TC-031 saved')).toBeInTheDocument();
    expect(record('TC-031')).toMatchObject({ priority: 'critical', status: 'approved' });
  });

  it('lets engineers edit drafts only, without the priority', async () => {
    const db = getDb();
    const approved = db.testCases.find(
      (entry) => entry.projectId === CLINIC && entry.status === 'approved',
    );
    const pending = db.testCases.find(
      (entry) => entry.projectId === CLINIC && entry.status === 'pending-review',
    );
    visit(`/${approved?.id ?? ''}`, CLINIC);

    const decided = await screen.findByRole('region', { name: approved?.id ?? '' });
    expect(await within(decided).findByText(/^Decided/)).toBeInTheDocument();
    expect(within(decided).queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument();

    cleanup();
    visit(`/${pending?.id ?? ''}`, CLINIC);
    const draft = await screen.findByRole('region', { name: pending?.id ?? '' });
    await userEvent.click(await within(draft).findByRole('button', { name: 'Edit' }));
    expect(await within(draft).findByRole('combobox', { name: 'Type' })).toBeInTheDocument();
    expect(within(draft).queryByRole('combobox', { name: 'Priority' })).not.toBeInTheDocument();
  });

  it('keeps Edit open on reload and asks before leaving with changes', async () => {
    const router = visit('/TC-045?edit');

    const panel = await screen.findByRole('region', { name: 'TC-045' });
    const form = await within(panel).findByRole('form', { name: 'Edit TC-045' });
    await userEvent.type(
      within(form).getByRole('textbox', { name: 'Step 1, what to do' }),
      ' again',
    );
    const list = screen.getByRole('navigation', { name: 'Test cases' });
    await userEvent.click(within(list).getByRole('link', { name: /TC-031/ }));

    const dialog = await screen.findByRole('dialog', { name: 'Discard your changes to TC-045?' });
    expect(router.state.location.pathname).toMatch(/\/TC-045$/);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Discard' }));

    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/TC-031$/));
    expect(await screen.findByRole('region', { name: 'TC-031' })).toBeInTheDocument();
    expect(record('TC-045')?.steps[0]?.action).not.toMatch(/again$/);
  });
});
