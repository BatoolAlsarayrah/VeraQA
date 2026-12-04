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
    expect(within(panel).getByRole('link', { name: 'BUG-007' })).toBeInTheDocument();
    expect(within(panel).getByText(/^Decided by/)).toBeInTheDocument();
    expect(
      within(panel).queryByRole('button', { name: 'Return to review' }),
    ).not.toBeInTheDocument();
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
});
