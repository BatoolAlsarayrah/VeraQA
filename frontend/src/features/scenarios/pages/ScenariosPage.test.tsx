import { render, screen, waitFor, within } from '@testing-library/react';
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

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('901px') || query.includes('1101px') || query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => vi.unstubAllGlobals());

function visit(search = '', project = ECOM) {
  setCurrentProject(project);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${project}/scenarios${search}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const group = (name: RegExp) => screen.findByRole('region', { name });
const rowOf = (id: string) => screen.getByText(id).closest('li') as HTMLElement;

describe('ScenariosPage', () => {
  it('groups scenarios by requirement, by priority, with their test cases', async () => {
    visit();

    const lockout = await group(/^REQ-014 /);
    const rows = within(lockout).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent?.match(/SC-\d+/)?.[0])).toEqual([
      'SC-007',
      'SC-008',
      'SC-009',
    ]);

    await userEvent.click(
      within(rows[0] as HTMLElement).getByRole('button', { name: /test cases/ }),
    );
    expect(within(lockout).getByRole('link', { name: 'TC-031' })).toBeInTheDocument();
    expect(within(lockout).getAllByText(/^Last result:/)[0]).toHaveTextContent(
      'Last result: Failed',
    );
    expect(within(rows[2] as HTMLElement).getByText('Pending review')).toBeInTheDocument();
  });

  it('approves in the row, moves to the next pending one, and undoes', async () => {
    visit();

    await userEvent.click(await screen.findByRole('button', { name: 'Approve SC-009' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Approve SC-004' })).toHaveFocus(),
    );
    expect(screen.getByText('SC-004 is next.')).toBeInTheDocument();
    expect(within(rowOf('SC-009')).queryByText('Pending review')).not.toBeInTheDocument();

    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Approve SC-009' })).toBeInTheDocument();
    expect(getDb().scenarios.find((entry) => entry.id === 'SC-009')?.status).toBe('pending-review');
  });

  it('keeps the filters through approve and Undo, and moves to the next one they show', async () => {
    const other = getDb().scenarios.find(
      (entry) => entry.projectId === ECOM && entry.id === 'SC-008',
    );
    if (other) other.status = 'pending-review';
    const router = visit('?requirement=REQ-014&q=SC');
    const kept = () => {
      expect(router.state.location.search).toBe('?requirement=REQ-014&q=SC');
      expect(screen.getByRole('combobox', { name: 'Requirement' })).toHaveValue('REQ-014');
      expect(screen.getByRole('searchbox', { name: 'Search scenarios' })).toHaveValue('SC');
    };

    await userEvent.click(await screen.findByRole('button', { name: 'Approve SC-009' }));
    // SC-004 is pending too, but the filters only show REQ-014's scenarios.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Approve SC-008' })).toHaveFocus(),
    );
    expect(screen.getByText('SC-008 is next.')).toBeInTheDocument();
    kept();

    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('button', { name: 'Approve SC-009' })).toBeInTheDocument();
    kept();
  });

  it('rejects with a reason and shows it as rejected', async () => {
    visit();

    await userEvent.click(await screen.findByRole('button', { name: 'Reject SC-009' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reject SC-009' });
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: 'Reason' }),
      'The reset email belongs to REQ-015.',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reject scenario' }));

    expect(await within(rowOf('SC-009')).findAllByText('Rejected')).toHaveLength(2);
    expect(screen.getByText('SC-009 rejected')).toBeInTheDocument();
  });

  it('approves every pending scenario, then says all are decided', async () => {
    visit();

    await userEvent.click(await screen.findByRole('button', { name: 'Approve all pending' }));
    const dialog = await screen.findByRole('dialog', { name: 'Approve 2 scenarios?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Approve 2' }));

    expect(await screen.findByText('2 scenarios approved')).toBeInTheDocument();
    const total = getDb().scenarios.filter((entry) => entry.projectId === ECOM).length;
    expect(
      await screen.findByRole('region', { name: `All ${String(total)} scenarios are decided` }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve all pending' })).not.toBeInTheDocument();
  });

  it('filters by search, status and requirement from the URL', async () => {
    const router = visit('?status=pending-review');

    await group(/^REQ-014 /);
    expect(screen.getAllByRole('button', { name: /^Approve SC-/ })).toHaveLength(2);
    expect(screen.queryByText('SC-007')).not.toBeInTheDocument();

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search scenarios' }),
      'nothing like it',
    );

    expect(await screen.findByText('No scenarios match')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(router.state.location.search).toBe('');
    expect(await screen.findByText('SC-007')).toBeInTheDocument();
  });

  it('keeps scenario review limited to a QA engineer’s assigned items', async () => {
    visit('', 'clinic-booking-app');

    expect(
      await screen.findByText(/^Review and approve scenarios assigned to you/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Approve/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Reject/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit SC-006' })).toHaveAttribute(
      'href',
      '/projects/clinic-booking-app/scenarios/SC-006?edit',
    );
    expect(screen.queryByRole('link', { name: 'Edit SC-001' })).not.toBeInTheDocument();
  });
});
