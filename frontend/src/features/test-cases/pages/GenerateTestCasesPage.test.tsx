import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { setFlags } from '@/mocks/api';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';
import type { TestCaseGenerationResult } from '@/types';

import { generateTestCases } from '../api';

mockServer();

const ECOM = 'e-commerce-portal-v2';
const base = `/projects/${ECOM}`;

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('901px') || query.includes('1101px') || query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => vi.unstubAllGlobals());

function visit(path: string) {
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, { initialEntries: [`${base}${path}`] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

function approvePending() {
  for (const entry of getDb().scenarios) {
    if (entry.projectId === ECOM && entry.status === 'pending-review') entry.status = 'approved';
  }
}

function ready() {
  const db = getDb();
  const covered = new Set(
    db.testCases.filter((entry) => entry.projectId === ECOM).map((entry) => entry.scenarioId),
  );
  return db.scenarios.filter(
    (entry) => entry.projectId === ECOM && entry.status === 'approved' && !covered.has(entry.id),
  ).length;
}

function slowDown(jobId: string, done: number) {
  const job = getDb().jobs.find((entry) => entry.id === jobId);
  if (!job) return;
  job.duration = 600_000;
  job.startedAt = new Date(Date.now() - job.duration * done).toISOString();
}

const resultOf = (jobId: string) =>
  getDb().jobs.find((entry) => entry.id === jobId)?.result as TestCaseGenerationResult;

describe('Generate test cases', () => {
  it('starts from Test scenarios and shows the drafting progress', async () => {
    setFlags({ instantJobs: false });
    approvePending();
    const total = ready();
    const router = visit('/scenarios');

    await userEvent.click(
      await screen.findByRole('button', {
        name: `Generate test cases from ${String(total)} approved`,
      }),
    );

    await waitFor(() => expect(router.state.location.pathname).toBe(`${base}/test-cases/generate`));
    const jobId = new URLSearchParams(router.state.location.search).get('job') ?? '';
    slowDown(jobId, 0.5);

    expect(
      await screen.findByRole('heading', { name: 'Generating test cases' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `Writing steps and test data for ${String(total)} approved scenarios. You can leave this page; we’ll notify you when the drafts are ready.`,
      ),
    ).toBeInTheDocument();
    const progress = await screen.findByRole('progressbar');
    await waitFor(() =>
      expect(progress).toHaveAccessibleName(
        new RegExp(`^[1-9]\\d* of ${String(total)} scenarios done$`),
      ),
    );
    expect(screen.getByText('Writing steps…')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'What the AI does' })).toHaveTextContent(
      'Writes test cases for the normal path, wrong input and limits.',
    );
  });

  it('offers it once every scenario is decided', async () => {
    approvePending();
    visit('/scenarios');

    const done = await screen.findByRole('region', { name: /^All 13 scenarios are decided/ });
    expect(
      within(done).getByRole('button', {
        name: `Generate test cases from ${String(ready())} approved`,
      }),
    ).toBeInTheDocument();
  });

  it('sums up the drafts and the scenarios that need test data', async () => {
    setFlags({ instantJobs: true });
    approvePending();
    const jobId = await generateTestCases(ECOM);
    visit(`/test-cases/generate?job=${jobId}`);

    const result = resultOf(jobId);
    expect(
      await screen.findByRole('heading', { name: `${String(result.drafted)} test cases drafted` }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `From ${String(result.read)} approved scenarios. ${String(result.covered)} are covered; 1 needs test data first.`,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${String(result.covered)} of ${String(result.read)} Scenarios covered`),
    ).toBeInTheDocument();

    const gaps = screen.getByRole('region', { name: '1 scenario got no test cases' });
    expect(gaps).toHaveTextContent(result.needsTestData[0]?.reason ?? '');
    expect(within(gaps).getByRole('link', { name: 'Add test data to SC-002' })).toHaveAttribute(
      'href',
      `${base}/scenarios/SC-002?edit=test-data`,
    );
    expect(screen.getByRole('link', { name: 'Review test cases' })).toHaveAttribute(
      'href',
      `${base}/test-cases`,
    );
  });

  it('opens a draft’s steps in place', async () => {
    setFlags({ instantJobs: true });
    approvePending();
    const jobId = await generateTestCases(ECOM);
    visit(`/test-cases/generate?job=${jobId}`);

    const [first, second] = resultOf(jobId).groups[0]?.testCases ?? [];
    const drafts = await screen.findByRole('region', { name: 'Test case drafts' });
    const opened = within(drafts).getByRole('button', { name: new RegExp(`^${first?.id ?? ''}`) });
    expect(opened).toHaveAttribute('aria-expanded', 'true');
    const steps = await within(drafts).findByRole('list', { name: `Steps of ${first?.id ?? ''}` });
    expect(within(steps).getAllByRole('listitem').length).toBeGreaterThan(0);
    expect(within(steps).getAllByText('Expected:').length).toBeGreaterThan(0);
    expect(within(drafts).getByRole('link', { name: `Open ${first?.id ?? ''}` })).toHaveAttribute(
      'href',
      `${base}/test-cases/${first?.id ?? ''}`,
    );

    await userEvent.click(opened);
    expect(opened).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(
      within(drafts).getByRole('button', { name: new RegExp(`^${second?.id ?? ''}`) }),
    );
    expect(
      await within(drafts).findByRole('list', { name: `Steps of ${second?.id ?? ''}` }),
    ).toBeInTheDocument();
  });

  it('says when drafting stopped and lets the person try again', async () => {
    setFlags({ instantJobs: true, failJob: true });
    approvePending();
    const jobId = await generateTestCases(ECOM);
    const router = visit(`/test-cases/generate?job=${jobId}`);

    expect(
      await screen.findByRole('heading', { name: 'Test case drafting stopped' }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(router.state.location.search).not.toBe(`?job=${encodeURIComponent(jobId)}`),
    );
    expect(await screen.findByRole('heading', { name: /test cases drafted$/ })).toBeInTheDocument();
  });

  it('cancels and goes back to Test scenarios', async () => {
    setFlags({ instantJobs: false });
    approvePending();
    const jobId = await generateTestCases(ECOM);
    slowDown(jobId, 0.2);
    const router = visit(`/test-cases/generate?job=${jobId}`);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`${base}/scenarios`));
    expect(getDb().jobs.find((entry) => entry.id === jobId)?.cancelled).toBe(true);
  });

  it('has nothing to show without a drafting job', async () => {
    visit('/test-cases/generate');

    expect(await screen.findByRole('heading', { name: 'Generate test cases' })).toBeInTheDocument();
    expect(screen.getByText('No test case drafting to show')).toBeInTheDocument();
  });
});
