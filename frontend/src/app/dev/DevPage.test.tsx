import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { queryClient, request } from '@/lib';
import { getFlags } from '@/mocks/api';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';

import { Providers } from '../providers';
import { routes } from '../routes';

mockServer();

function visit(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

describe('dev mock controls', () => {
  it('resets the demo data and signs Batool Hani back in, even from signed out', async () => {
    const user = userEvent.setup();
    const db = getDb();
    db.requirements = [];
    db.signedIn = null;
    const router = visit('/dev');

    await user.click(await screen.findByRole('button', { name: 'Reset demo data' }));
    const dialog = screen.getByRole('dialog', { name: 'Reset demo data?' });
    await user.click(within(dialog).getByRole('button', { name: 'Reset demo data' }));

    expect(await screen.findByRole('heading', { name: 'Your projects' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/projects');
    expect(getDb().signedIn).toBe('batool-hani');
    expect(getDb().requirements.length).toBeGreaterThan(0);
  });

  it('fails the next request once', async () => {
    const user = userEvent.setup();
    visit('/dev');
    const button = await screen.findByRole('button', { name: 'Fail the next request' });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    await user.click(button);

    expect(screen.getByText('The next request will fail with a server error.')).toBeInTheDocument();
    expect(getFlags().failNext).toBe(true);
    await expect(request('/session', z.unknown())).rejects.toMatchObject({ status: 500 });
    await expect(request('/session', z.unknown())).resolves.toBeTruthy();
  });

  it('fails the next AI job', async () => {
    const user = userEvent.setup();
    visit('/dev');

    await user.click(await screen.findByRole('button', { name: 'Fail the next AI job' }));

    expect(
      screen.getByText('The next analysis or generation will stop halfway.'),
    ).toBeInTheDocument();
    expect(getFlags().failJob).toBe(true);
  });

  it('switches instant AI jobs and the slow network', async () => {
    const user = userEvent.setup();
    visit('/dev');

    await user.click(await screen.findByRole('switch', { name: /Instant AI jobs/ }));
    await user.click(screen.getByRole('switch', { name: /Slow network/ }));

    expect(getFlags()).toMatchObject({ instantJobs: false, slowNetwork: true });
  });

  it('shows the latest reset link and can make links expired', async () => {
    const user = userEvent.setup();
    getDb().resetLink = {
      email: 'lina.saeed@shop-team.com',
      token: 'abc-123',
      createdAt: new Date().toISOString(),
      used: false,
    };
    visit('/dev');

    expect(await screen.findByRole('link', { name: '/reset-password/abc-123' })).toHaveAttribute(
      'href',
      '/reset-password/abc-123',
    );
    await user.click(screen.getByRole('switch', { name: /Make reset links expired/ }));

    expect(getFlags().expiredLinks).toBe(true);
  });

  it('signs in as another demo person, even while signed out', async () => {
    const user = userEvent.setup();
    getDb().signedIn = null;
    const router = visit('/dev');

    await user.click(await screen.findByRole('button', { name: 'Sign in as Qays Kaled' }));

    expect(getDb().signedIn).toBe('qays-kaled');
    expect(await screen.findByRole('heading', { name: 'Your projects' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/projects');
  });

  it('changes the role in the mock’s memberships', async () => {
    const user = userEvent.setup();
    visit('/dev');

    await user.selectOptions(
      await screen.findByRole('combobox', { name: 'E-Commerce Portal v2' }),
      'developer',
    );

    expect(
      getDb().memberships.find(
        (entry) => entry.projectId === 'e-commerce-portal-v2' && entry.personId === 'batool-hani',
      )?.role,
    ).toBe('developer');
  });

  it('closes BUG-003 so TC-040 is ready to run again', async () => {
    const user = userEvent.setup();
    visit('/dev');

    await user.click(await screen.findByRole('button', { name: 'Close BUG-003' }));

    expect(screen.getByText('BUG-003 is closed. Reset demo data to undo it.')).toBeInTheDocument();
    const db = getDb();
    expect(
      db.defects.find(
        (entry) => entry.projectId === 'e-commerce-portal-v2' && entry.id === 'BUG-003',
      )?.status,
    ).toBe('closed');
    expect(
      db.entries.find(
        (entry) =>
          entry.projectId === 'e-commerce-portal-v2' && entry.blocked?.defectId === 'BUG-003',
      )?.readyToRunAgain,
    ).toBe(true);
    expect(
      db.notifications.some(
        (entry) => entry.title === 'BUG-003 is closed. TC-040 can be run again.',
      ),
    ).toBe(true);
  });
});
