import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { setFlags } from '@/mocks/api';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';
import type { AnalysisResult } from '@/types';

import { analyzeTyped } from '../api';

mockServer();

const ECOM = 'e-commerce-portal-v2';

function visit(search = '') {
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${ECOM}/requirements/analysis${search}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const start = async (text = 'The system shall export orders as CSV.') => ({
  jobId: await analyzeTyped(ECOM, text),
});

const steps = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((item) => item.textContent);

describe('AI analysis', () => {
  it('follows a running analysis step by step', async () => {
    setFlags({ instantJobs: false });
    const { jobId } = await start();
    const job = getDb().jobs.find((entry) => entry.id === jobId);
    if (job) {
      job.duration = 600_000;
      job.startedAt = new Date(Date.now() - job.duration * 0.6).toISOString();
    }
    visit();

    expect(
      await screen.findByRole('heading', { name: 'Analyzing your requirements' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Step 3 of 4.')).toBeInTheDocument();
    expect(steps()).toEqual([
      'Reading your requirements. Done1 line',
      'Splitting it into requirements. Done1 requirement found in 1 section',
      'Checking each one. In progressWorking on it',
      'Drafting suggested rewrites. Waiting',
    ]);
    expect(screen.queryByRole('link', { name: 'Review requirements' })).not.toBeInTheDocument();
  });

  it('sums up a finished analysis and leads to the review', async () => {
    const { jobId } = await start();
    visit();

    expect(await screen.findByRole('heading', { name: 'Analysis complete' })).toBeInTheDocument();
    const result = getDb().jobs.find((entry) => entry.id === jobId)?.result as AnalysisResult;
    const issues = result.ambiguous + result.missingInformation + result.contradictions;
    expect(
      screen.getByText(
        `${String(result.requirements)} requirement${result.requirements === 1 ? '' : 's'}, ${String(issues)} issue${issues === 1 ? '' : 's'} flagged. Every suggestion is a draft until you approve it.`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review requirements' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/requirements`,
    );
    expect(screen.getByRole('link', { name: 'Add more requirements' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/requirements/new`,
    );
  });

  it('reports repeated requirements detected during analysis', async () => {
    const statement = 'The system shall archive orders securely';
    const { jobId } = await start(`${statement}\n${statement.toUpperCase()}.`);
    visit(`?job=${jobId}`);

    expect(await screen.findByText(/1 duplicate requirement detected/)).toHaveTextContent(
      'Matching submissions were retained as drafts for review instead of being skipped. Compare them with the existing requirement before approving.',
    );
    expect(getDb().requirements.filter((entry) => entry.text.startsWith(statement))).toHaveLength(
      1,
    );
  });

  it('says where a failed analysis stopped and offers to try again', async () => {
    setFlags({ failJob: true });
    await start();
    visit();

    expect(await screen.findByRole('heading', { name: 'Analysis stopped' })).toBeInTheDocument();
    expect(
      screen.getByText('The AI couldn’t split your requirements. Try again in a moment.'),
    ).toBeInTheDocument();
    expect(steps()[2]).toBe('Checking each one. StoppedStopped here');
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/requirements/new`,
    );
  });

  it('opens the analysis a notification points at', async () => {
    const { jobId: first } = await start('First batch.');
    setFlags({ failJob: true });
    await start('Second batch.');
    visit(`?job=${first}`);

    expect(await screen.findByRole('heading', { name: 'Analysis complete' })).toBeInTheDocument();
  });

  it('says when there is no analysis to show', async () => {
    visit();

    expect(await screen.findByText('No analysis to show')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add requirements' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/requirements/new`,
    );
  });
});
