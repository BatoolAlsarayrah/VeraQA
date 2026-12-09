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

const next = () => screen.findByRole('region', { name: 'What happens next' });

const actions = async () =>
  within(await next())
    .queryAllByRole('button')
    .map((button) => button.textContent);

const status = () =>
  screen.getByRole('list', { name: 'Lifecycle' }).querySelector('[aria-current]');

describe('Acting on a defect from its page', () => {
  it('offers QA the retest actions, with the failed one first', async () => {
    visit('defects/BUG-004');
    expect(await actions()).toEqual(['Retest failed', 'Retest passed']);
  });

  it('offers the assigned developer their next move', async () => {
    visit('defects/BUG-003', 'qays-kaled');
    expect(await actions()).toEqual(['Start fixing again']);
  });

  it('hides someone else’s defect from a developer', async () => {
    visit('defects/BUG-012', 'qays-kaled');
    expect(await screen.findByText('BUG-012 doesn’t exist')).toBeInTheDocument();
  });

  it('marks a defect fixed with a note, then sends it when the toast closes', async () => {
    const user = timed();
    visit('defects/BUG-009', 'qays-kaled');

    expect(await actions()).toEqual(['Mark as fixed', 'Mark as invalid']);
    await user.click(screen.getByRole('button', { name: 'Mark as fixed' }));
    const dialog = await screen.findByRole('dialog', { name: 'Mark as fixed' });
    await user.click(within(dialog).getByRole('button', { name: 'Mark as fixed' }));
    expect(
      await within(dialog).findByText('Write a fix note before you mark it fixed.'),
    ).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Fix note'), 'Trim the token before comparing.');
    await user.click(within(dialog).getByRole('button', { name: 'Mark as fixed' }));

    expect(screen.getByText('BUG-009 marked as fixed')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Fixed');
    expect(within(await next()).getByRole('heading', { name: 'Fixed' })).toHaveFocus();
    expect(record('BUG-009')?.status).toBe('in-progress');

    closeToast();
    await waitFor(() => expect(record('BUG-009')?.status).toBe('fixed'));
    const notes = await screen.findByRole('region', { name: 'Developer notes' });
    expect(await within(notes).findByText('Trim the token before comparing.')).toBeInTheDocument();
  });

  it('puts the defect back on Undo and never sends the action', async () => {
    const user = timed();
    visit('defects/BUG-004');

    await user.click(await screen.findByRole('button', { name: 'Retest passed' }));
    expect(screen.getByText('BUG-004 closed')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Closed');
    expect(await actions()).toEqual(['Reopen']);

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('Undone. BUG-004 is back in Retest.')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Retest');
    expect(screen.getByRole('button', { name: 'Retest failed' })).toHaveFocus();
    closeToast();
    await act(() => Promise.resolve());
    expect(record('BUG-004')?.status).toBe('retest');
  });

  it('shows the server’s 409 in place and the real state', async () => {
    const user = timed();
    visit('defects/BUG-007');

    await user.click(await screen.findByRole('button', { name: 'Start retest' }));
    const bug = record('BUG-007');
    if (bug) bug.status = 'invalid';
    closeToast();

    expect(
      await within(await next()).findByText('BUG-007 is Invalid, so it can’t go to retest now.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(status()).toHaveTextContent('Invalid'));
  });

  it('shows the server’s 403 in place when the defect was given to someone else', async () => {
    const user = timed();
    const bug = record('BUG-003');
    if (bug) bug.assigneeId = 'maria-ayman';
    visit('defects/BUG-003', 'maria-ayman');

    await user.click(await screen.findByRole('button', { name: 'Start fixing again' }));
    if (bug) bug.assigneeId = 'qays-kaled';
    closeToast();

    expect(
      await within(await next()).findByText(
        'BUG-003 is assigned to Qays Kaled, so only Qays Kaled can do that.',
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(status()).toHaveTextContent('Reopened'));
  });

  it('makes a closed defect’s blocked tests ready to run again', async () => {
    const user = timed();
    const bug = record('BUG-003');
    if (bug) bug.status = 'retest';
    const router = visit('defects/BUG-003');

    await user.click(await screen.findByRole('button', { name: 'Retest passed' }));
    closeToast();
    await waitFor(() => expect(record('BUG-003')?.status).toBe('closed'));

    await act(() => router.navigate(`/projects/${ECOM}/my-work`));
    const ready = await screen.findByRole('region', { name: /Ready to run again/ });
    expect(within(ready).getByText('TC-040', { exact: false })).toBeInTheDocument();
  });
});

describe('Changing the developer', () => {
  const picker = async () => {
    const trigger = await screen.findByRole('button', { name: 'Change developer' });
    const element = document.getElementById(trigger.getAttribute('popovertarget') ?? '');
    if (!element) throw new Error('No developer picker');
    expect(element).toHaveAttribute('aria-label', 'Assign BUG-012 to');
    return { trigger, element };
  };

  it('lists the developers with their open defects and reassigns with Undo', async () => {
    const user = timed();
    visit('defects/BUG-012');

    const { trigger, element } = await picker();
    await user.click(trigger);
    const people = within(element).getAllByRole('button', { hidden: true });
    await waitFor(() => expect(people.length).toBeGreaterThan(0));
    expect(people.map((person) => person.querySelector('.font-semibold')?.textContent)).toEqual([
      'Qays Kaled',
      'Lina Saeed',
      'Maria Ayman',
    ]);
    const lina = within(element).getByRole('button', { name: /Lina Saeed/, hidden: true });
    expect(lina).toHaveAttribute('aria-current', 'true');
    expect(lina).toHaveTextContent('Assigned');
    const qays = within(element).getByRole('button', { name: /Qays Kaled/, hidden: true });
    expect(qays).toHaveTextContent(/\d+ open defects?/);

    await user.click(qays);
    expect(screen.getByText('BUG-012 assigned to Qays Kaled')).toBeInTheDocument();
    expect(trigger.closest('dd')?.firstChild).toHaveTextContent('Qays Kaled');
    expect(record('BUG-012')?.assigneeId).toBe('lina-saeed');

    closeToast();
    await waitFor(() => expect(record('BUG-012')?.assigneeId).toBe('qays-kaled'));
    const history = screen.getByRole('region', { name: 'History and retests' });
    expect(await within(history).findByText(/assigned it to Qays Kaled/)).toBeInTheDocument();
  });

  it('isn’t offered without manage', async () => {
    visit('defects/BUG-012', 'batool-mahmoud');
    await screen.findByRole('region', { name: 'Details' });
    expect(screen.queryByRole('button', { name: 'Change developer' })).not.toBeInTheDocument();
  });

  it('isn’t offered once the defect is fixed', async () => {
    visit('defects/BUG-007');
    await screen.findByRole('region', { name: 'Details' });
    expect(screen.queryByRole('button', { name: 'Change developer' })).not.toBeInTheDocument();
  });
});
