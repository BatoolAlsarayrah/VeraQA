import { act, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { rememberJob, request } from '@/lib';
import { setFlags } from '@/mocks/api';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';
import { JobStart } from '@/types';

import { Providers } from '../providers';
import { routes } from './routes';

mockServer();

const lead = '/projects/e-commerce-portal-v2';

function banner() {
  return screen.queryByText(/^(Analyzing|Analysis complete)/)?.closest('[role="status"]') ?? null;
}

function visit(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

function analyze(text = 'The system shall export orders.\nThe cart shall update quickly.') {
  return request(`${lead}/requirements/typed`, JobStart, { method: 'POST', body: { text } });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('analysis banner', () => {
  it('follows a running analysis through its steps, then says what it found', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    setFlags({ instantJobs: false });
    await analyze();
    visit(`${lead}/dashboard`);

    expect(await screen.findByText('Analyzing your requirements, step 1 of 4')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open analysis' })).toHaveAttribute(
      'href',
      `${lead}/requirements/analysis`,
    );

    await act(() => vi.advanceTimersByTimeAsync(11_000));

    expect(
      await screen.findByText('Analysis complete: 2 requirements, 1 issue'),
    ).toBeInTheDocument();
    expect(within(banner() as HTMLElement).getByRole('link', { name: 'Review' })).toHaveAttribute(
      'href',
      `${lead}/requirements`,
    );
  });

  it('stays off the Add requirements and AI analysis pages', async () => {
    setFlags({ instantJobs: false });
    await analyze();
    visit(`${lead}/requirements/new`);

    expect(await screen.findByRole('heading', { name: 'Add requirements' })).toBeInTheDocument();
    expect(banner()).toBeNull();
  });

  it('stays off for someone who cannot add requirements', async () => {
    getDb().signedIn = 'batool-mahmoud';
    setFlags({ instantJobs: false });
    visit(`${lead}/dashboard`);

    expect(
      await screen.findByRole('heading', { name: 'E-Commerce Portal v2' }),
    ).toBeInTheDocument();
    expect(banner()).toBeNull();
  });

  it('goes away once a finished analysis is seen on Requirements', async () => {
    const { jobId } = await analyze();
    rememberJob('e-commerce-portal-v2', 'analysis', jobId);
    visit(`${lead}/requirements`);

    expect(await screen.findByRole('heading', { name: 'Requirements' })).toBeInTheDocument();
    await waitFor(() => {
      expect(sessionStorage.getItem('veraqa-jobs')).toBe('{"e-commerce-portal-v2":{}}');
    });
    expect(banner()).toBeNull();
  });
});

describe('scenario drafting banner', () => {
  function draft() {
    const db = getDb();
    for (const entry of db.requirements) {
      if (entry.projectId === 'e-commerce-portal-v2' && entry.status === 'pending-review') {
        entry.status = 'approved';
      }
    }
    return request(`${lead}/scenarios/generate`, JobStart, { method: 'POST' });
  }

  const drafting = () =>
    screen
      .queryAllByRole('status')
      .find((element) =>
        /^(Drafting test scenarios|\d+ scenario drafts? (is|are) ready)/.test(
          element.textContent ?? '',
        ),
      ) ?? null;

  it('follows the drafting on other pages, then links to the drafts', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    setFlags({ instantJobs: false });
    const { jobId } = await draft();
    visit(`${lead}/dashboard`);

    await waitFor(() =>
      expect(drafting()).toHaveTextContent(
        /^Drafting test scenarios, \d+ of \d+ requirements read/,
      ),
    );
    expect(
      within(drafting() as HTMLElement).getByRole('link', { name: 'Open progress' }),
    ).toHaveAttribute('href', `${lead}/scenarios/generate?job=${jobId}`);

    await act(() => vi.advanceTimersByTimeAsync(11_000));

    await waitFor(() =>
      expect(drafting()).toHaveTextContent(/^\d+ scenario drafts? (is|are) ready for review/),
    );
    expect(within(drafting() as HTMLElement).getByRole('link', { name: 'Review' })).toHaveAttribute(
      'href',
      `${lead}/scenarios`,
    );
  });

  it('stays off its own progress page', async () => {
    setFlags({ instantJobs: false });
    const { jobId } = await draft();
    visit(`${lead}/scenarios/generate?job=${jobId}`);

    expect(
      await screen.findByRole('heading', { name: 'Generating test scenarios' }),
    ).toBeInTheDocument();
    expect(drafting()).toBeNull();
  });

  it('goes away once the drafts are seen on Test scenarios', async () => {
    setFlags({ instantJobs: true });
    const { jobId } = await draft();
    rememberJob('e-commerce-portal-v2', 'scenario-generation', jobId);
    visit(`${lead}/scenarios`);

    expect(await screen.findByRole('heading', { name: 'Test scenarios' })).toBeInTheDocument();
    await waitFor(() => {
      expect(sessionStorage.getItem('veraqa-jobs')).toBe('{"e-commerce-portal-v2":{}}');
    });
    expect(drafting()).toBeNull();
  });

  it('stays off for someone who can’t start drafting', async () => {
    setFlags({ instantJobs: false });
    await draft();
    getDb().signedIn = 'batool-mahmoud';
    visit(`${lead}/dashboard`);

    expect(
      await screen.findByRole('heading', { name: 'E-Commerce Portal v2' }),
    ).toBeInTheDocument();
    expect(drafting()).toBeNull();
  });
});
