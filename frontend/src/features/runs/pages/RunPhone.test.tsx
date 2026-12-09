import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { mockServer } from '@/mocks/server';

mockServer();

function visit(path: string, wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: (wide && query.includes('901px')) || query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/e-commerce-portal-v2/runs/${path}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return userEvent.setup();
}

const shell = () => document.querySelector('[data-shell]');
const bar = () => document.querySelector<HTMLElement>('[data-pinned]');
const result = () => screen.getByRole('heading', { name: /^Result/ }).closest('section, div');

describe('Test runs on a phone', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hides the tab bar and pins the result with Save result', async () => {
    visit('12/TC-032', false);

    await screen.findByRole('group', { name: 'Result of step 1' });
    expect(shell()).toHaveAttribute('data-detail');
    const pinned = bar();
    if (!pinned) throw new Error('No pinned result');
    expect(pinned).toHaveTextContent('Result Not run');
    expect(within(pinned).getByRole('button', { name: 'Save result' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Save result' })).toHaveLength(1);
  });

  it('keeps the pinned result up to date and offers Run again later when blocked', async () => {
    const user = visit('12/TC-032', false);

    await user.click(
      within(await screen.findByRole('group', { name: 'Result of step 1' })).getByRole('button', {
        name: 'Blocked',
      }),
    );

    const pinned = bar();
    if (!pinned) throw new Error('No pinned result');
    expect(pinned).toHaveTextContent('Result Blocked');
    expect(within(pinned).getByRole('button', { name: 'Run again later' })).toBeVisible();
  });

  it('pins nothing on a saved result, where Run again sits in the Result panel', async () => {
    visit('12/TC-031', false);

    expect(await screen.findByRole('button', { name: 'Run again' })).toBeVisible();
    expect(bar()).toBeNull();
    expect(shell()).toHaveAttribute('data-detail');
  });

  it('shows the tab bar again on the run', async () => {
    visit('12', false);

    await screen.findByRole('heading', { level: 1, name: /Run\s+12/ });
    expect(shell()).not.toHaveAttribute('data-detail');
  });

  it('keeps Save result in the Result panel from 901px', async () => {
    visit('12/TC-032', true);

    await screen.findByRole('group', { name: 'Result of step 1' });
    expect(shell()).not.toHaveAttribute('data-detail');
    expect(bar()).toBeNull();
    const panel = result();
    if (!(panel instanceof HTMLElement)) throw new Error('No Result panel');
    expect(within(panel).getByRole('button', { name: 'Save result' })).toBeVisible();
  });
});
