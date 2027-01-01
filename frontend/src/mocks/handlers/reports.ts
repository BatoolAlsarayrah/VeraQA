import { HttpResponse } from 'msw';

import { type Report, ReportPeriod } from '@/types';

import { api } from '../api';
import type { Db } from '../db';
import { inProject, person } from '../rules';
import { bySeverity, currentRun, isOpen, lastResult } from '../work';
import { workload } from './members';

const DAY = 24 * 60 * 60 * 1000;

function defectSeverityBreakdown(defects: Db['defects'], severity: Db['defects'][number]['severity']) {
  const matching = defects.filter((defect) => defect.severity === severity && defect.status !== 'invalid');
  const open = matching.filter((defect) => ['open', 'reopened', 'in-progress'].includes(defect.status)).length;
  const retest = matching.filter((defect) => defect.status === 'fixed' || defect.status === 'retest').length;
  const closed = matching.filter((defect) => defect.status === 'closed').length;
  return { open, retest, closed, total: open + retest + closed };
}

function coverage(db: Db, projectId: string) {
  const approved = db.requirements.filter(
    (entry) => entry.projectId === projectId && entry.status === 'approved',
  );
  return approved.map((requirement) => {
    const scenarios = db.scenarios.filter(
      (entry) =>
        entry.projectId === projectId &&
        entry.requirementId === requirement.id &&
        entry.status === 'approved',
    );
    const testCases = db.testCases.filter(
      (entry) =>
        entry.projectId === projectId &&
        entry.status === 'approved' &&
        scenarios.some((scenario) => scenario.id === entry.scenarioId),
    );
    return {
      requirement: { id: requirement.id, title: requirement.title },
      scenarios: scenarios.length,
      testCases: testCases.length,
      passed: testCases.filter((entry) => lastResult(db, projectId, entry.id) === 'passed').length,
      openDefects: db.defects.filter(
        (defect) =>
          defect.projectId === projectId &&
          isOpen(defect) &&
          testCases.some((entry) => entry.id === defect.source?.testCaseId),
      ).length,
    };
  });
}

function report(db: Db, projectId: string, period: ReportPeriod): Report {
  const requirements = db.requirements.filter((entry) => entry.projectId === projectId);
  const rows = coverage(db, projectId);
  const run = currentRun(db, projectId);
  const runEntries = run
    ? db.entries.filter((entry) => entry.projectId === projectId && entry.run === run.number)
    : [];
  const since = period === '30d' ? Date.now() - 30 * DAY : null;
  const runs = db.runs
    .filter(
      (entry) =>
        entry.projectId === projectId &&
        (period === 'all' ||
          (period === 'active'
            ? entry.status === 'active'
            : Date.parse(entry.startedAt) >= (since ?? 0))),
    )
    .sort((a, b) => a.number - b.number)
    .map((entry) => {
      const results = db.entries.filter(
        (item) => item.projectId === projectId && item.run === entry.number,
      );
      const count = (result: string) => results.filter((item) => item.result === result).length;
      return {
        number: entry.number,
        passed: count('passed'),
        failed: count('failed'),
        blocked: count('blocked'),
        notRun: count('not-run'),
      };
    });
  const aiItems = [...requirements, ...db.scenarios, ...db.testCases].filter(
    (entry) =>
      entry.projectId === projectId && entry.origin === 'ai' && entry.status !== 'pending-review',
  );
  const edited = (entry: (typeof aiItems)[number]) =>
    entry.history.some((event) => event.action === 'edited' || event.action === 'rewrite-accepted');
  const ran = runEntries.filter((entry) => entry.result !== 'not-run');
  const confirmed = ran.filter((entry) => entry.result === 'passed' || entry.result === 'failed');
  const defects = db.defects.filter((entry) => entry.projectId === projectId);

  return {
    period,
    requirements: {
      total: requirements.length,
      approved: requirements.filter((entry) => entry.status === 'approved').length,
      pending: requirements.filter((entry) => entry.status === 'pending-review').length,
    },
    scenarioCoverage: {
      covered: rows.filter((row) => row.scenarios > 0).length,
      total: rows.length,
    },
    testCaseCoverage: {
      covered: rows.filter((row) => row.testCases > 0).length,
      total: rows.length,
    },
    passRate: {
      run: run?.number ?? null,
      passed: ran.filter((entry) => entry.result === 'passed').length,
      ran: confirmed.length,
      blocked: ran.filter((entry) => entry.result === 'blocked').length,
      notRun: runEntries.filter((entry) => entry.result === 'not-run').length,
      total: runEntries.length,
    },
    openDefects: bySeverity(defects),
    defectBreakdown: {
      critical: defectSeverityBreakdown(defects, 'critical'),
      high: defectSeverityBreakdown(defects, 'high'),
      medium: defectSeverityBreakdown(defects, 'medium'),
      low: defectSeverityBreakdown(defects, 'low'),
    },
    defectStatuses: {
      open: defects.filter((entry) => entry.status === 'open' || entry.status === 'reopened').length,
      inProgress: defects.filter((entry) => entry.status === 'in-progress').length,
      readyForRetest: defects.filter((entry) => entry.status === 'fixed' || entry.status === 'retest').length,
      closed: defects.filter((entry) => entry.status === 'closed').length,
      invalid: defects.filter((entry) => entry.status === 'invalid').length,
    },
    topOpenDefects: defects
      .filter(isOpen)
      .sort((a, b) => {
        const rank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
        return rank[a.severity] - rank[b.severity] || b.id.localeCompare(a.id);
      })
      .slice(0, 5)
      .map(({ id, title, severity, status }) => ({ id, title, severity, status })),
    runs,
    coverage: rows,
    ai: {
      accepted: aiItems.filter((entry) => entry.status === 'approved' && !edited(entry)).length,
      edited: aiItems.filter((entry) => entry.status === 'approved' && edited(entry)).length,
      rejected: aiItems.filter((entry) => entry.status === 'rejected').length,
    },
    workload: db.memberships
      .filter((entry) => entry.projectId === projectId)
      .map((entry) => {
        const load = workload(db, projectId, entry.personId, entry.role);
        return {
          person: person(db, entry.personId),
          role: entry.role,
          done: load.done,
          total: load.assigned,
        };
      }),
  };
}

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export const reportHandlers = [
  api.get('/projects/:projectId/reports', (context) => {
    const { projectId } = inProject(context, 'manage');
    const period = ReportPeriod.catch('30d').parse(context.url.searchParams.get('period') ?? '30d');
    return report(context.db, projectId, period);
  }),

  api.get('/projects/:projectId/reports/export.csv', (context) => {
    const { projectId } = inProject(context, 'manage');
    const header = ['Requirement', 'Title', 'Scenarios', 'Test cases', 'Passed', 'Open defects'];
    const lines = coverage(context.db, projectId).map((row) =>
      [
        row.requirement.id,
        row.requirement.title,
        row.scenarios,
        row.testCases,
        row.passed,
        row.openDefects,
      ]
        .map(csvCell)
        .join(','),
    );
    return new HttpResponse([header.join(','), ...lines].join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${projectId}-coverage.csv"`,
      },
    });
  }),
];
