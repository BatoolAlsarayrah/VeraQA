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

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function visit(search = '') {
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${ECOM}/defects${search}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const ids = (list: HTMLElement) =>
  within(list)
    .getAllByRole('listitem')
    .map((item) => item.textContent.match(/BUG-\d+/)?.[0]);

const column = async (name: string) => screen.findByRole('list', { name });

describe('Defects board', () => {
  it('shows the five working columns with counts and the folded closed and invalid rows', async () => {
    visit();

    expect(await screen.findByText('7 open. Each one is linked to the test that found it.'));
    expect(ids(await column('Open'))).toEqual(['BUG-012']);
    expect(ids(await column('In progress'))).toEqual(['BUG-010', 'BUG-009']);
    expect(ids(await column('Fixed'))).toEqual(['BUG-007', 'BUG-005']);
    expect(ids(await column('Retest'))).toEqual(['BUG-004']);
    expect(ids(await column('Reopened'))).toEqual(['BUG-003']);
    expect(screen.getByRole('heading', { name: 'Fixed 2' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Closed' })).not.toBeInTheDocument();

    const card = within(await column('Fixed')).getAllByRole('listitem')[0];
    expect(within(card!).getByText('High')).toBeInTheDocument();
    expect(within(card!).getByText('TC-031')).toBeInTheDocument();
    expect(within(card!).getByRole('img', { name: 'Assigned to Qays Kaled' })).toBeInTheDocument();
    expect(
      within(card!).getByRole('link', {
        name: 'Account locks after 6 failed attempts instead of 5',
      }),
    ).toHaveAttribute('href', `/projects/${ECOM}/defects/BUG-007`);
  });

  it('shows and hides the closed and invalid defects', async () => {
    const user = userEvent.setup();
    visit();

    await user.click(await screen.findByRole('button', { name: 'Show 4 closed' }));
    expect(ids(await column('Closed'))).toEqual(['BUG-008', 'BUG-001', 'BUG-006', 'BUG-002']);
    const hide = screen.getByRole('button', { name: 'Hide closed' });
    expect(hide).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('button', { name: 'Show 1 invalid' }));
    expect(ids(await column('Invalid'))).toEqual(['BUG-011']);

    await user.click(hide);
    expect(await screen.findByRole('button', { name: 'Show 4 closed' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('filters by severity and developer and keeps the filters in the URL', async () => {
    const user = userEvent.setup();
    const router = visit();

    await column('Open');
    const developer = screen.getByRole('combobox', { name: 'Developer' });
    expect(
      within(developer)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Everyone', 'Lina Saeed', 'Qays Kaled']);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Severity' }), 'High');
    expect(router.state.location.search).toBe('?severity=high');
    await waitFor(async () => expect(ids(await column('In progress'))).toEqual(['BUG-010']));
    expect(ids(await column('Fixed'))).toEqual(['BUG-007', 'BUG-005']);
    expect(within(screen.getByRole('region', { name: 'Open 0' })).getByText('Nothing here'));

    await user.selectOptions(developer, 'Lina Saeed');
    expect(router.state.location.search).toBe('?severity=high&developer=lina-saeed');
    await waitFor(() =>
      expect(screen.queryByRole('list', { name: 'Fixed' })).not.toBeInTheDocument(),
    );
    expect(ids(await column('In progress'))).toEqual(['BUG-010']);
  });

  it('reads the filters from the URL', async () => {
    visit('?developer=qays-kaled');

    expect(ids(await column('Fixed'))).toEqual(['BUG-007', 'BUG-005']);
    expect(screen.getByRole('combobox', { name: 'Developer' })).toHaveValue('qays-kaled');
    expect(within(screen.getByRole('region', { name: 'Open 0' })).getByText('Nothing here'));
    expect(screen.getByText('7 open. Each one is linked to the test that found it.'));
  });

  it('shows developers only their own defects, without the developer filter', async () => {
    getDb().signedIn = 'qays-kaled';
    visit();

    expect(await screen.findByRole('heading', { name: 'Your defects', level: 1 }));
    expect(
      await screen.findByText('4 assigned to you. Move each one along as you work on it.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Developer' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Severity' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Open 0' })).getByText('Nothing here'));
    for (const name of ['In progress', 'Fixed', 'Reopened'])
      for (const item of within(await column(name)).getAllByRole('listitem'))
        expect(within(item).getByRole('img', { name: 'Assigned to Qays Kaled' }));
  });
});

describe('Defects board on phones', () => {
  beforeEach(() => screenWidth(false));

  it('shows one status at a time from sideways tabs kept in the URL', async () => {
    const user = userEvent.setup();
    const router = visit();

    const tabs = await screen.findByRole('tablist', { name: 'Defects by status' });
    expect(
      within(tabs)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual([
      'Open 1',
      'In progress 2',
      'Fixed 2',
      'Retest 1',
      'Reopened 1',
      'Closed 4',
      'Invalid 1',
    ]);
    expect(within(tabs).getByRole('tab', { selected: true })).toHaveTextContent('Open');
    expect(ids(await column('Open'))).toEqual(['BUG-012']);
    expect(screen.queryByRole('list', { name: 'Fixed' })).not.toBeInTheDocument();

    await user.click(within(tabs).getByRole('tab', { name: 'Closed 4' }));
    expect(router.state.location.search).toBe('?status=closed');
    expect(await column('Closed')).toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    expect(within(tabs).getByRole('tab', { name: 'Invalid 1' })).toHaveFocus();
    expect(router.state.location.search).toBe('?status=invalid');
    expect(await screen.findByRole('tabpanel', { name: 'Invalid 1' })).toBeInTheDocument();
  });

  it('opens the status from the URL with the filters above', async () => {
    visit('?status=retest&severity=high');

    expect(await screen.findByRole('tab', { selected: true })).toHaveTextContent('Retest');
    expect(screen.getByRole('combobox', { name: 'Severity' })).toHaveValue('high');
    expect(await screen.findByText('Nothing here')).toBeInTheDocument();
  });
});
