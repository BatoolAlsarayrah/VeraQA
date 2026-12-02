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
import type { ScenarioGenerationResult } from '@/types';

import { generateScenarios } from '../api';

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
  const db = getDb();
  const pending = db.requirements.filter(
    (entry) => entry.projectId === ECOM && entry.status === 'pending-review',
  );
  for (const entry of pending) entry.status = 'approved';
  return pending.map((entry) => entry.id);
}

function ready() {
  const db = getDb();
  const covered = new Set(
    db.scenarios.filter((entry) => entry.projectId === ECOM).map((entry) => entry.requirementId),
  );
  return db.requirements.filter(
    (entry) => entry.projectId === ECOM && entry.status === 'approved' && !covered.has(entry.id),
  ).length;
}

function slowDown(jobId: string, done: number) {
  const job = getDb().jobs.find((entry) => entry.id === jobId);
  if (!job) return;
  job.duration = 600_000;
  job.startedAt = new Date(Date.now() - job.duration * done).toISOString();
}

describe('Generate scenarios', () => {
  it('starts from Requirements and shows the drafting progress', async () => {
    setFlags({ instantJobs: false });
    approvePending();
    const total = ready();
    const router = visit('/requirements');

    const [start] = await screen.findAllByRole('button', {
      name: `Generate scenarios from ${String(total)} approved`,
    });
    if (start) await userEvent.click(start);

    await waitFor(() => expect(router.state.location.pathname).toBe(`${base}/scenarios/generate`));
    const jobId = new URLSearchParams(router.state.location.search).get('job') ?? '';
    slowDown(jobId, 0.5);

    expect(
      await screen.findByRole('heading', { name: 'Generating test scenarios' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `Reading ${String(total)} approved requirements. You can leave this page; we’ll notify you when the drafts are ready.`,
      ),
    ).toBeInTheDocument();
    const progress = await screen.findByRole('progressbar');
    await waitFor(() =>
      expect(progress).toHaveAccessibleName(
        new RegExp(`^[1-9]\\d* of ${String(total)} requirements read$`),
      ),
    );
    expect(screen.getByText('Drafting scenarios…')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'What the AI does' })).toHaveTextContent(
      'Links every scenario to the requirement it came from.',
    );
  });

  it('sums up the drafts, the requirements too vague to draft and links each one', async () => {
    setFlags({ instantJobs: true });
    approvePending();
    const jobId = await generateScenarios(ECOM);
    visit(`/scenarios/generate?job=${jobId}`);

    const result = getDb().jobs.find((entry) => entry.id === jobId)
      ?.result as ScenarioGenerationResult;
    expect(
      await screen.findByRole('heading', { name: `${String(result.drafted)} scenarios drafted` }),
    ).toBeInTheDocument();
    expect(screen.getByText(`${String(result.drafted)} Scenarios drafted`)).toBeInTheDocument();
    expect(
      screen.getByText(`${String(result.covered)} of ${String(result.read)} Requirements covered`),
    ).toBeInTheDocument();

    const count = result.tooVague.length;
    const vague = screen.getByRole('region', {
      name: `${String(count)} requirement${count === 1 ? '' : 's'} got no scenarios`,
    });
    expect(vague).toHaveTextContent('They’re too vague to test.');
    const first = result.tooVague[0];
    expect(
      within(vague).getByRole('link', { name: `Open ${first?.requirement.id ?? ''}` }),
    ).toHaveAttribute('href', `${base}/requirements/${first?.requirement.id ?? ''}`);
    expect(vague).toHaveTextContent(first?.reason ?? '');

    const drafts = screen.getByRole('region', { name: 'Scenario drafts' });
    const top = result.groups[0];
    const group = within(drafts).getByRole('group', {
      name: `${top?.requirement.id ?? ''} ${top?.requirement.title ?? ''}`,
    });
    const scenario = top?.scenarios[0];
    expect(within(group).getByRole('link', { name: scenario?.id })).toHaveAttribute(
      'href',
      `${base}/scenarios/${scenario?.id ?? ''}`,
    );
    expect(within(group).getAllByText('AI draft').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Review scenarios' })).toHaveAttribute(
      'href',
      `${base}/scenarios`,
    );
  });

  it('shows the rest of the drafts on request', async () => {
    setFlags({ instantJobs: true });
    approvePending();
    const jobId = await generateScenarios(ECOM);
    visit(`/scenarios/generate?job=${jobId}`);

    const result = getDb().jobs.find((entry) => entry.id === jobId)
      ?.result as ScenarioGenerationResult;
    const more = await screen.findByRole('button', {
      name: `Show ${String(result.drafted - 6)} more scenarios`,
    });
    await userEvent.click(more);

    const drafts = screen.getByRole('region', { name: 'Scenario drafts' });
    expect(within(drafts).getAllByText('AI draft')).toHaveLength(result.drafted);
  });

  it('says when drafting stopped and lets the person try again', async () => {
    setFlags({ instantJobs: true, failJob: true });
    approvePending();
    const jobId = await generateScenarios(ECOM);
    const router = visit(`/scenarios/generate?job=${jobId}`);

    expect(
      await screen.findByRole('heading', { name: 'Scenario drafting stopped' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'The AI stopped before it finished. Try again in a moment. Nothing was saved from it.',
      ),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(router.state.location.search).not.toBe(`?job=${encodeURIComponent(jobId)}`),
    );
    expect(await screen.findByRole('heading', { name: /scenarios drafted$/ })).toBeInTheDocument();
  });

  it('cancels and goes back to Requirements', async () => {
    setFlags({ instantJobs: false });
    approvePending();
    const jobId = await generateScenarios(ECOM);
    slowDown(jobId, 0.2);
    const router = visit(`/scenarios/generate?job=${jobId}`);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`${base}/requirements`));
    expect(getDb().jobs.find((entry) => entry.id === jobId)?.cancelled).toBe(true);
  });

  it('says so when scenarios are already being drafted', async () => {
    setFlags({ instantJobs: false });
    approvePending();
    slowDown(await generateScenarios(ECOM), 0.2);
    visit('/requirements');

    const [start] = await screen.findAllByRole('button', { name: /^Generate scenarios from/ });
    if (start) await userEvent.click(start);

    expect(
      await screen.findByText(
        'Drafts are already being generated in this project. Wait for them to finish.',
      ),
    ).toBeInTheDocument();
  });

  it('has nothing to show without a drafting job', async () => {
    visit('/scenarios/generate');

    expect(
      await screen.findByRole('heading', { name: 'Generate test scenarios' }),
    ).toBeInTheDocument();
    expect(screen.getByText('No scenario drafting to show')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open requirements' })).toHaveAttribute(
      'href',
      `${base}/requirements`,
    );
  });
});
