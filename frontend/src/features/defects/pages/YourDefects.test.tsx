import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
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
    matches: query.includes('reduce') || query.includes('901px') || query.includes('1101px'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function visit(path: string, as = 'batool-hani') {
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

const closeToast = () =>
  act(() => {
    vi.advanceTimersByTime(6000);
  });

const record = (id: string) =>
  getDb().defects.find((entry) => entry.projectId === ECOM && entry.id === id);

describe('Your defects', () => {
  it('says when nothing is assigned to the developer', async () => {
    for (const defect of getDb().defects) {
      if (defect.assigneeId === 'qays-kaled') defect.assigneeId = 'lina-saeed';
    }
    visit('defects', 'qays-kaled');

    expect(await screen.findByText('Nothing assigned to you')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Your defects' })).toBeInTheDocument();
    expect(screen.queryByText(/assigned to you\. Move each one/)).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Severity' })).not.toBeInTheDocument();
  });

  it('links a developer’s defect page nowhere past the defect itself', async () => {
    visit('defects/BUG-007', 'qays-kaled');

    await screen.findByRole('region', { name: 'Details' });
    const links = [...document.querySelectorAll('main a')].map((link) => link.getAttribute('href'));
    expect(links.every((href) => href?.startsWith(`/projects/${ECOM}/defects`))).toBe(true);
    expect(screen.queryByText(/REQ-|SC-0/)).not.toBeInTheDocument();
  });

  it('goes back to the list when a held action finds the defect given to someone else', async () => {
    const user = timed();
    const router = visit('defects/BUG-003', 'qays-kaled');

    await user.click(await screen.findByRole('button', { name: 'Start fixing again' }));
    const bug = record('BUG-003');
    if (bug) bug.assigneeId = 'lina-saeed';
    closeToast();

    expect(
      await screen.findByText('BUG-003 is now assigned to someone else, so it’s off your list.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe(`/projects/${ECOM}/defects`));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Your defects' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(document.querySelector('[data-defect="BUG-003"]')).not.toBeInTheDocument(),
    );
    expect(screen.queryByText('BUG-003 doesn’t exist')).not.toBeInTheDocument();
  });
});
