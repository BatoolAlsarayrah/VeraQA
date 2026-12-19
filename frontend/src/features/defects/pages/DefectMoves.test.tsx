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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function visit(as = 'batool-hani') {
  getDb().signedIn = as;
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, { initialEntries: [`/projects/${ECOM}/defects`] });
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

const record = (id: string) =>
  getDb().defects.find((entry) => entry.projectId === ECOM && entry.id === id);

const card = (id: string) => document.querySelector<HTMLElement>(`[data-defect="${id}"]`);

const columnOf = (id: string) =>
  card(id)?.closest('section')?.querySelector('h2')?.firstChild?.textContent;

async function panel(id: string) {
  const trigger = await screen.findByRole('button', { name: `Move ${id} to…` });
  const element = document.getElementById(trigger.getAttribute('popovertarget') ?? '');
  if (!element) throw new Error(`No move menu for ${id}`);
  expect(element).toHaveAttribute('aria-label', `Move ${id} to`);
  return { trigger, element };
}

async function choose(user: ReturnType<typeof userEvent.setup>, id: string, to: string) {
  const { trigger, element } = await panel(id);
  await user.click(trigger);
  await user.click(within(element).getByRole('button', { name: to, hidden: true }));
}

const menu = async (id: string) =>
  within((await panel(id)).element)
    .getAllByRole('button', { hidden: true })
    .map((button) => button.textContent);

describe('Moving defects on the board', () => {
  it('offers QA only the retest moves, and nothing on defects waiting for a developer', async () => {
    visit();

    await screen.findByRole('button', { name: 'Move BUG-007 to…' });
    expect(await menu('BUG-007')).toEqual(['Retest']);
    expect(await menu('BUG-004')).toEqual(['Closed, retest passed', 'Reopened, retest failed']);
    for (const id of ['BUG-012', 'BUG-009', 'BUG-003'])
      expect(screen.queryByRole('button', { name: `Move ${id} to…` })).not.toBeInTheDocument();
    expect(within(card('BUG-012')!).getByRole('link')).toBeInTheDocument();
    expect(card('BUG-007')!.querySelector('a [data-move], [data-move] a')).toBeNull();
    await waitFor(() => expect(card('BUG-007')).toHaveClass('cursor-grab'));
    expect(card('BUG-012')).not.toHaveClass('cursor-grab');
  });

  it('moves the card at once and sends the move when the Undo toast closes', async () => {
    const user = timed();
    visit();

    await choose(user, 'BUG-007', 'Retest');
    expect(columnOf('BUG-007')).toBe('Retest');
    expect(screen.getByText('BUG-007 moved to Retest')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move BUG-007 to…' })).toHaveFocus();
    expect(record('BUG-007')?.status).toBe('fixed');

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    await waitFor(() => expect(record('BUG-007')?.status).toBe('retest'));
    expect(columnOf('BUG-007')).toBe('Retest');
  });

  it('puts the card back on Undo and never sends the move', async () => {
    const user = timed();
    visit();

    await choose(user, 'BUG-004', 'Closed, retest passed');
    expect(card('BUG-004')).toBeNull();
    expect(screen.getByRole('button', { name: 'Show 5 closed' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Undo' }));

    expect(columnOf('BUG-004')).toBe('Retest');
    expect(screen.getByText('Undone. BUG-004 is back in Retest.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move BUG-004 to…' })).toHaveFocus();
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    await act(() => Promise.resolve());
    expect(record('BUG-004')?.status).toBe('retest');
  });

  it('asks what happened before a failed retest, and leaves the card where it was on Cancel', async () => {
    const user = userEvent.setup();
    visit();

    await choose(user, 'BUG-004', 'Reopened, retest failed');
    const dialog = await screen.findByRole('dialog', { name: 'Retest failed' });
    expect(within(dialog).getByText('Say what happened this time. Lina Saeed sees this note.'));
    await user.click(within(dialog).getByRole('button', { name: 'Reopen defect' }));
    expect(
      await within(dialog).findByText('Say what happened before you record the failed retest.'),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(columnOf('BUG-004')).toBe('Retest');
    expect(screen.queryByText('BUG-004 reopened')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Move BUG-004 to…' })).toHaveFocus(),
    );
  });

  it('records the failed retest with its note, sent at once when the page is hidden', async () => {
    const user = userEvent.setup();
    visit();

    await choose(user, 'BUG-004', 'Reopened, retest failed');
    const dialog = await screen.findByRole('dialog', { name: 'Retest failed' });
    await user.type(within(dialog).getByRole('textbox', { name: 'What happened' }), 'Still hidden');
    await user.click(within(dialog).getByRole('button', { name: 'Reopen defect' }));

    expect(columnOf('BUG-004')).toBe('Reopened');
    expect(screen.getByText('BUG-004 reopened')).toBeInTheDocument();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));

    await waitFor(() => expect(record('BUG-004')?.status).toBe('reopened'));
    expect(record('BUG-004')?.retests.at(-1)).toMatchObject({
      outcome: 'failed',
      note: 'Still hidden',
    });
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('lets the developer mark a defect fixed with a note, sent on leaving the board', async () => {
    const user = userEvent.setup();
    const router = visit('qays-kaled');

    expect(await menu('BUG-009')).toEqual(['Fixed', 'Invalid']);
    expect(await menu('BUG-003')).toEqual(['In progress']);
    expect(screen.queryByRole('button', { name: 'Move BUG-007 to…' })).not.toBeInTheDocument();

    await choose(user, 'BUG-009', 'Fixed');
    const dialog = await screen.findByRole('dialog', { name: 'Mark as fixed' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Fix note' }), 'Queued the email');
    await user.click(within(dialog).getByRole('button', { name: 'Mark as fixed' }));

    expect(columnOf('BUG-009')).toBe('Fixed');
    expect(screen.getByText('BUG-009 marked as fixed')).toBeInTheDocument();
    await waitFor(() => expect(within(card('BUG-009')!).getByRole('link')).toHaveFocus());
    expect(record('BUG-009')?.status).toBe('in-progress');

    await act(() => router.navigate(`/projects/${ECOM}/defects/BUG-005`));
    await waitFor(() => expect(record('BUG-009')?.status).toBe('fixed'));
    expect(record('BUG-009')?.notes.at(-1)?.text).toBe('Queued the email');
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('gives a project manager fix moves only on defects assigned to them', async () => {
    const bug = record('BUG-012');
    if (bug) bug.assigneeId = 'maria-ayman';
    visit('maria-ayman');

    expect(await menu('BUG-012')).toEqual(['In progress', 'Invalid']);
    expect(await menu('BUG-007')).toEqual(['Retest']);
    expect(screen.queryByRole('button', { name: 'Move BUG-009 to…' })).not.toBeInTheDocument();
  });

  it('shows the server’s message and the real state when a move fails', async () => {
    const user = timed();
    visit();

    await choose(user, 'BUG-007', 'Retest');
    const bug = record('BUG-007');
    if (bug) bug.status = 'invalid';
    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(
      await screen.findByText('BUG-007 is Invalid, so it can’t go to retest now.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(card('BUG-007')).toBeNull());
    expect(screen.getByRole('button', { name: 'Show 2 invalid' })).toBeInTheDocument();
  });
});

describe('Moving defects on phones', () => {
  it('moves from the card’s menu and hands focus to the current tab once the card leaves it', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const user = userEvent.setup();
    const router = visit();
    await act(() => router.navigate(`/projects/${ECOM}/defects?status=fixed`));

    await choose(user, 'BUG-007', 'Retest');
    expect(card('BUG-007')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Fixed 1' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Retest 2' })).toBeInTheDocument();
    expect(card('BUG-005')).not.toHaveClass('cursor-grab');

    cleanup();
    await waitFor(() => expect(record('BUG-007')?.status).toBe('retest'));
  });
});
