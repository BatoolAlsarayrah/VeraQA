import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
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
  vi.stubEnv('VITE_API_MODE', 'mock');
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
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function visit() {
  getDb().signedIn = 'batool-hani';
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${ECOM}/defects/BUG-004`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  vi.useFakeTimers({ shouldAdvanceTime: true });
  return { router, user: userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) }) };
}

const closeToast = () =>
  act(() => {
    vi.advanceTimersByTime(6000);
  });

const bug = () =>
  getDb().defects.find((entry) => entry.projectId === ECOM && entry.id === 'BUG-004');

const next = () => screen.findByRole('region', { name: 'What happens next' });

function retestCalls(spy: { mock: { calls: Parameters<typeof fetch>[] } }) {
  return spy.mock.calls.filter(([input]) =>
    (input instanceof Request ? input.url : input.toString()).endsWith('/BUG-004/retest'),
  );
}

describe('Retesting BUG-004 as the QA lead', () => {
  it('closes it on Retest passed, sent without keepalive so the mock answers', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    const { user } = visit();

    await user.click(within(await next()).getByRole('button', { name: 'Retest passed' }));
    expect(screen.getByText('BUG-004 closed')).toBeInTheDocument();
    closeToast();

    await waitFor(() => expect(bug()?.status).toBe('closed'));
    expect(bug()?.retests.at(-1)).toMatchObject({ n: 1, outcome: 'passed' });
    expect(retestCalls(spy).map(([, init]) => init?.keepalive)).toEqual([false]);
    expect(
      await within(await next()).findByRole('heading', { level: 3, name: 'Closed' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/doesn’t exist/)).not.toBeInTheDocument();
  });

  it('reopens it on Retest failed with what happened', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    const { user } = visit();

    await user.click(within(await next()).getByRole('button', { name: 'Retest failed' }));
    const dialog = await screen.findByRole('dialog', { name: 'Retest failed' });
    await user.type(
      within(dialog).getByRole('textbox', { name: 'What happened' }),
      'Still hidden on a small phone',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Reopen defect' }));
    expect(screen.getByText('BUG-004 reopened')).toBeInTheDocument();
    closeToast();

    await waitFor(() => expect(bug()?.status).toBe('reopened'));
    expect(bug()?.retests.at(-1)).toMatchObject({
      n: 1,
      outcome: 'failed',
      note: 'Still hidden on a small phone',
    });
    expect(retestCalls(spy).map(([, init]) => init?.keepalive)).toEqual([false]);
    expect(await screen.findByText('Still hidden on a small phone')).toBeInTheDocument();
    expect(screen.queryByText(/doesn’t exist/)).not.toBeInTheDocument();
  });

  it('sends a held retest when QA leaves the page before the toast closes', async () => {
    const { router, user } = visit();

    await user.click(within(await next()).getByRole('button', { name: 'Retest passed' }));
    await act(() => router.navigate(`/projects/${ECOM}/defects`));

    await waitFor(() => expect(bug()?.status).toBe('closed'));
    expect(screen.queryByText('BUG-004 closed')).not.toBeInTheDocument();
  });
});
