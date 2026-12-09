import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import type { Job } from '@/types';

import { AnalysisBanner } from './AnalysisBanner';

const base = {
  id: 'job-1',
  projectId: 'p',
  step: 1,
  steps: Array.from({ length: 4 }, (_, n) => ({
    label: `Step ${String(n)}`,
    detail: null,
    status: 'waiting' as const,
  })),
  progress: 0.4,
  startedAt: '2026-12-02T10:00:00.000Z',
  finishedAt: null,
  error: null,
};

const analysisResult = {
  requirements: 26,
  duplicates: 0,
  sections: 4,
  ambiguous: 5,
  missingInformation: 2,
  contradictions: 1,
  rewrites: 3,
};

const items = (progress: ('done' | 'running' | 'waiting')[]) =>
  progress.map((state, n) => ({
    id: `REQ-0${String(10 + n)}`,
    title: `Requirement ${String(n)}`,
    progress: state,
    drafted: state === 'done' ? 1 : 0,
  }));

function renderBanner(job: Job) {
  render(
    <MemoryRouter>
      <AnalysisBanner projectId="p" job={job} />
    </MemoryRouter>,
  );
}

describe('AnalysisBanner', () => {
  it('names a single file and links to the analysis while it runs', () => {
    renderBanner({
      ...base,
      kind: 'analysis',
      status: 'running',
      files: ['SRS_v2.pdf'],
      result: null,
    });

    expect(screen.getByRole('status')).toHaveTextContent('Analyzing SRS_v2.pdf, step 2 of 4');
    expect(screen.getByRole('link', { name: 'Open analysis' })).toHaveAttribute(
      'href',
      '/projects/p/requirements/analysis',
    );
  });

  it('counts the files when there is more than one', () => {
    renderBanner({
      ...base,
      kind: 'analysis',
      status: 'running',
      step: 0,
      files: ['SRS_v2.pdf', 'NFR_addendum.docx'],
      result: null,
    });

    expect(screen.getByRole('status')).toHaveTextContent('Analyzing 2 files, step 1 of 4');
  });

  it('reports what was found and links to Requirements when done', () => {
    renderBanner({
      ...base,
      kind: 'analysis',
      status: 'done',
      files: ['SRS_v2.pdf'],
      result: analysisResult,
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Analysis complete: 26 requirements, 8 issues',
    );
    expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute(
      'href',
      '/projects/p/requirements',
    );
  });

  it('counts the requirements read while scenarios are drafted', () => {
    renderBanner({
      ...base,
      kind: 'scenario-generation',
      status: 'running',
      items: items(['done', 'done', 'running', 'waiting']),
      result: null,
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Drafting test scenarios, 2 of 4 requirements read',
    );
    expect(screen.getByRole('link', { name: 'Open progress' })).toHaveAttribute(
      'href',
      '/projects/p/scenarios/generate?job=job-1',
    );
  });

  it('says how many scenario drafts are ready, then links to Test scenarios', () => {
    renderBanner({
      ...base,
      kind: 'scenario-generation',
      status: 'done',
      items: items(['done']),
      result: { drafted: 9, read: 21, covered: 19, duplicates: 0, tooVague: [], groups: [] },
    });

    expect(screen.getByRole('status')).toHaveTextContent('9 scenario drafts are ready for review');
    expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute(
      'href',
      '/projects/p/scenarios',
    );
  });

  it('follows test-case generation the same way', () => {
    renderBanner({
      ...base,
      kind: 'test-case-generation',
      status: 'running',
      items: items(['done', 'running', 'waiting']),
      result: null,
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Writing test cases, 1 of 3 scenarios done',
    );
    expect(screen.getByRole('link', { name: 'Open progress' })).toHaveAttribute(
      'href',
      '/projects/p/test-cases/generate?job=job-1',
    );
  });
});
