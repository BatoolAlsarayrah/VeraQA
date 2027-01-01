import { cleanup, render, screen, within } from '@testing-library/react';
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
  vi.unstubAllGlobals();
});

function visit(search = '', wide = true) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') || (wide && /901px|1101px/.test(query)),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  getDb().signedIn = 'batool-hani';
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${ECOM}/traceability${search}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const map = (id: string) => screen.findByRole('region', { name: `Trace for ${id}` });

describe('Traceability', () => {
  it('offers only approved requirements and starts with the first', async () => {
    visit();

    const picker = await screen.findByRole('combobox', { name: 'Requirement' });
    const approved = getDb().requirements.filter(
      (entry) => entry.projectId === ECOM && entry.status === 'approved',
    );
    expect(within(picker).getAllByRole('option')).toHaveLength(approved.length + 1);
    expect(picker).toHaveValue(approved[0]?.id);
    expect(await map(approved[0]?.id ?? '')).toBeInTheDocument();
  });

  it('follows the picked requirement along the line and keeps it in the URL', async () => {
    const user = userEvent.setup();
    const router = visit();

    await user.selectOptions(
      await screen.findByRole('combobox', { name: 'Requirement' }),
      'REQ-014',
    );
    expect(router.state.location.search).toBe('?requirement=REQ-014');

    const trace = await map('REQ-014');
    expect(within(trace).getByRole('link', { name: /^Requirement REQ-014/ })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/requirements/REQ-014`,
    );
    expect(within(trace).getByRole('link', { name: /^Scenario SC-007/ })).toBeInTheDocument();
    expect(
      within(trace).getByRole('link', {
        name: 'Test run Run 12, Sprint 4 regression: Failed at step 3, Failed',
      }),
    ).toHaveAttribute('href', `/projects/${ECOM}/runs/12/TC-031`);
    expect(
      within(trace).getByRole('link', {
        name: 'Defect BUG-007: Account locks after 6 failed attempts instead of 5, Fixed',
      }),
    ).toHaveAttribute('href', `/projects/${ECOM}/defects/BUG-007`);
    expect(within(trace).queryByText('SC-009')).not.toBeInTheDocument();
  });

  it('reads the requirement from the URL and sums up its line', async () => {
    visit('?requirement=REQ-014');

    const summary = await screen.findByRole('region', { name: 'REQ-014 Approved' });
    expect(
      within(summary).getByText(
        'The system shall lock the account for 15 minutes after 5 consecutive failed logins.',
      ),
    ).toBeInTheDocument();
    expect(
      within(summary).getByText(/^\d+ scenarios?, \d+ test cases?, \d+ defects?\.$/),
    ).toBeInTheDocument();
    expect(within(summary).getByRole('link', { name: 'Open requirement' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/requirements/REQ-014`,
    );
  });

  it('lists the coverage gaps across the project', async () => {
    visit('?requirement=REQ-019');

    const gaps = await screen.findByRole('region', { name: 'Coverage gaps' });
    const failing = within(gaps).getByRole('link', { name: /^5 failed or blocked tests/ });
    expect(failing).toHaveTextContent(
      'Including TC-005 and TC-031 (failed) and TC-040 (blocked by BUG-003).',
    );
    expect(failing).toHaveAttribute('href', `/projects/${ECOM}/defects`);
    expect(
      within(gaps).getByRole('link', { name: /^1 scenario has no test cases/ }),
    ).toHaveTextContent('SC-002 Refuse an email that is already registered.');
    expect(within(gaps).getByRole('link', { name: /haven’t been run/ })).toHaveTextContent(
      'for REQ-019',
    );
    expect(
      within(gaps).getByRole('link', { name: /^5 requirements are still pending review/ }),
    ).toHaveAttribute('href', `/projects/${ECOM}/requirements`);
  });

  it('runs the line top to bottom on phones, each stop holding the ones after it', async () => {
    visit('?requirement=REQ-014', false);

    const trace = await map('REQ-014');
    const run = within(trace)
      .getByRole('link', { name: /^Test run Run 12/ })
      .closest('li');
    const owner = run?.parentElement?.closest('li');
    expect(within(owner as HTMLElement).getAllByRole('link')[0]).toHaveAccessibleName(
      /^Test case TC-031/,
    );
    expect(
      within(run as HTMLElement).getByRole('link', { name: /^Defect BUG-007/ }),
    ).toBeInTheDocument();
  });
});
