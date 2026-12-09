import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { getDb } from '@/mocks/db';
import { mockServer, server } from '@/mocks/server';
import { focusedTitle } from '@/test/focus';

mockServer();

const ECOM = 'e-commerce-portal-v2';
const CLINIC = 'clinic-booking-app';

function visit(path: string) {
  render(
    <Providers>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </Providers>,
  );
}

const tests = (run: number) => screen.findByRole('region', { name: `Tests in Run ${String(run)}` });
const entry = (run: number, id: string) =>
  getDb().entries.find(
    (item) => item.projectId === ECOM && item.run === run && item.testCaseId === id,
  );

describe('Managing a test run', () => {
  it('reassigns a test to someone who can run tests', async () => {
    const user = userEvent.setup();
    visit(`/projects/${ECOM}/runs/12`);
    await tests(12);

    const who = await screen.findByRole('combobox', { name: 'Who runs TC-033' });
    expect(
      within(who)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Unassigned', 'Maria Ayman', 'Batool Hani', 'Batool Mahmoud']);

    await user.selectOptions(who, 'Batool Hani');
    expect(await screen.findByText('TC-033 assigned to Batool Hani')).toBeInTheDocument();
    expect(entry(12, 'TC-033')?.assigneeId).toBe('batool-hani');
    expect(who).toHaveValue('batool-hani');
    expect(who).toHaveFocus();

    await user.selectOptions(who, 'Unassigned');
    expect(await screen.findByText('TC-033 is unassigned')).toBeInTheDocument();
    expect(entry(12, 'TC-033')?.assigneeId).toBeNull();
  });

  it('says why a reassignment failed and keeps the old assignee', async () => {
    const user = userEvent.setup();
    server.use(
      http.patch('*/runs/12/entries/:tc', () =>
        HttpResponse.json(
          { error: { code: 'conflict', message: 'Run 12 is closed, so its tests can’t change.' } },
          { status: 409 },
        ),
      ),
    );
    visit(`/projects/${ECOM}/runs/12`);

    const who = await screen.findByRole('combobox', { name: 'Who runs TC-033' });
    await user.selectOptions(who, 'Batool Hani');
    expect(
      await screen.findByText('Run 12 is closed, so its tests can’t change.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(who).toHaveValue('batool-mahmoud');
    });
  });

  it('closes a run after saying how many tests are still not run', async () => {
    const user = userEvent.setup();
    visit(`/projects/${ECOM}/runs/12`);
    await tests(12);

    await user.click(screen.getByRole('button', { name: 'Close run' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Close Run 12 · Sprint 4 regression?',
    });
    expect(dialog).toHaveTextContent('12 tests are still not run and will stay that way.');
    await user.click(within(dialog).getByRole('button', { name: 'Close run' }));

    expect(await screen.findByText('Run 12 · Sprint 4 regression closed')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Close run' })).not.toBeInTheDocument();
    });
    await waitFor(() => expect(focusedTitle()).toBe('Run 12 · Sprint 4 regression'));
    expect(getDb().runs.find((run) => run.projectId === ECOM && run.number === 12)?.status).toBe(
      'closed',
    );
    const list = await tests(12);
    expect(within(list).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(list).queryByRole('link', { name: /^Run test/ })).not.toBeInTheDocument();
  });

  it('keeps a closed run as it is', async () => {
    visit(`/projects/${ECOM}/runs/11`);
    await tests(11);

    expect(screen.queryByRole('button', { name: 'Close run' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /^Who runs/ })).not.toBeInTheDocument();
  });

  it('lets a project manager reassign, close and run tests', async () => {
    getDb().signedIn = 'maria-ayman';
    visit(`/projects/${ECOM}/runs/12`);
    const list = await tests(12);

    expect(await screen.findByRole('combobox', { name: 'Who runs TC-033' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close run' })).toBeInTheDocument();
    expect(within(list).getByRole('link', { name: 'Run test TC-033' })).toBeInTheDocument();
  });

  it('shows a QA engineer who runs each test, without changing it', async () => {
    visit(`/projects/${CLINIC}/runs/3`);
    const list = await tests(3);

    expect(within(list).getAllByText('Batool Hani').length).toBeGreaterThan(0);
    expect(within(list).queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close run' })).not.toBeInTheDocument();
  });
});
