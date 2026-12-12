import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';

mockServer();

const ECOM = 'e-commerce-portal-v2';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function visit(path: string, as = 'batool-hani', wide = false) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') || (wide && /901px|1101px/.test(query)),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  getDb().signedIn = as;
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, { initialEntries: [`/projects/${ECOM}/${path}`] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

function timed() {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
}

const shell = () => document.querySelector('[data-shell]');
const bar = () => document.querySelector<HTMLElement>('[data-pinned]');
const next = () => screen.findByRole('region', { name: 'What happens next' });
const pinned = () =>
  waitFor(() => {
    const found = bar();
    if (!found) throw new Error('Nothing pinned yet');
    return found;
  });

describe('A defect on a phone', () => {
  it('hides the tab bar and pins the actions above the page', async () => {
    visit('defects/BUG-004');

    expect(within(await next()).queryAllByRole('button')).toEqual([]);
    expect(shell()).toHaveAttribute('data-detail');
    expect(
      within(bar() as HTMLElement)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Retest failed', 'Retest passed']);
  });

  it('pins nothing when there is nothing to do, and keeps the tab bar on the board', async () => {
    const router = visit('defects/BUG-012');

    await next();
    expect(bar()).toBeNull();
    expect(shell()).toHaveAttribute('data-detail');

    await act(() => router.navigate(`/projects/${ECOM}/defects`));
    await screen.findByRole('tablist');
    expect(shell()).not.toHaveAttribute('data-detail');
  });

  it('moves focus to the next pinned action after one is used', async () => {
    const user = userEvent.setup();
    visit('defects/BUG-005');

    await user.click(within(await pinned()).getByRole('button', { name: 'Start retest' }));
    expect(screen.getByText('BUG-005 moved to Retest')).toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(bar() as HTMLElement).getByRole('button', { name: 'Retest failed' }),
      ).toHaveFocus(),
    );
    await user.click(screen.getByRole('button', { name: 'Undo' }));
  });

  it('shows a refused action’s message in the pinned bar', async () => {
    const user = timed();
    visit('defects/BUG-007');

    await user.click(within(await pinned()).getByRole('button', { name: 'Start retest' }));
    const bug = getDb().defects.find((entry) => entry.projectId === ECOM && entry.id === 'BUG-007');
    if (bug) bug.status = 'invalid';
    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(
      await within(bar() as HTMLElement).findByText(
        'BUG-007 is Invalid, so it can’t go to retest now.',
      ),
    ).toBeInTheDocument();
    expect(within(await next()).queryByText(/can’t go to retest/)).not.toBeInTheDocument();
  });
});

describe('Your defects on a phone', () => {
  it('shows a developer one status at a time, with only their own defects', async () => {
    const user = userEvent.setup();
    const router = visit('defects', 'qays-kaled');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Your defects' }),
    ).toBeInTheDocument();
    await user.click(await screen.findByRole('tab', { name: /^Fixed/ }));
    expect(router.state.location.search).toBe('?status=fixed');
    const ids = () =>
      [...screen.getByRole('tabpanel').querySelectorAll('[data-defect]')].map((card) =>
        card.getAttribute('data-defect'),
      );
    await waitFor(() => expect(ids()).toEqual(expect.arrayContaining(['BUG-005', 'BUG-007'])));
    expect(ids()).not.toContain('BUG-004');
    expect(screen.queryByRole('combobox', { name: 'Developer' })).not.toBeInTheDocument();
  });
});
