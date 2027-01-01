import type { Trace } from '@/types';

import { api } from '../api';
import { inProject } from '../rules';
import { entriesFor, lastResult, lastRun } from '../work';

export const traceHandlers = [
  api.get('/projects/:projectId/traceability', (context): Trace => {
    const { projectId } = inProject(context, 'trace');
    const { db } = context;
    const inProjectOnly = <T extends { projectId: string }>(list: T[]) =>
      list.filter((entry) => entry.projectId === projectId);
    const requirements = inProjectOnly(db.requirements);
    const scenarios = inProjectOnly(db.scenarios);
    const testCases = inProjectOnly(db.testCases);
    const defects = inProjectOnly(db.defects);

    const defectDetails = (defect: (typeof defects)[number]) => {
      const person = db.people.find((entry) => entry.id === defect.assigneeId);
      return {
        id: defect.id,
        title: defect.title,
        status: defect.status,
        severity: defect.severity,
        priority: defect.priority,
        assignee: person ? { id: person.id, name: `${person.firstName} ${person.lastName}` } : null,
      };
    };
    const defectsOf = (testCaseId: string) =>
      defects
        .filter((defect) => defect.source?.testCaseId === testCaseId)
        .map(defectDetails);

    const runDetails = (testCaseId: string) => {
      const basic = lastRun(db, projectId, testCaseId);
      if (!basic) return null;
      const entry = entriesFor(db, projectId, testCaseId)
        .filter((item) => item.result !== 'not-run' && item.recordedAt)
        .sort((a, b) => (b.recordedAt ?? '').localeCompare(a.recordedAt ?? ''))[0];
      const run = db.runs.find((item) => item.projectId === projectId && item.number === basic.number);
      const person = entry?.recordedBy
        ? db.people.find((item) => item.id === entry.recordedBy)
        : null;
      return {
        ...basic,
        at: entry?.recordedAt ?? null,
        by: person ? `${person.firstName} ${person.lastName}` : null,
        environment: entry?.environment ?? run?.environment ?? null,
      };
    };

    const approvedCases = testCases.filter((entry) => entry.status === 'approved');

    return {
      requirements: requirements
        .filter((requirement) => requirement.status === 'approved')
        .map((requirement) => ({
          id: requirement.id,
          title: requirement.title,
          text: requirement.text,
          status: requirement.status,
          priority: requirement.priority,
          category: requirement.type,
          source: requirement.source,
          scenarios: scenarios
            .filter((scenario) => scenario.requirementId === requirement.id)
            .map((scenario) => ({
              id: scenario.id,
              title: scenario.title,
              status: scenario.status,
              type: scenario.type,
              priority: scenario.priority,
              testCases: testCases
                .filter((testCase) => testCase.scenarioId === scenario.id)
                .map((testCase) => {
                  const blockedEntry = entriesFor(db, projectId, testCase.id).find(
                    (entry) => entry.result === 'blocked' && entry.blocked,
                  );
                  const blocking = defects.find(
                    (defect) => defect.id === blockedEntry?.blocked?.defectId,
                  );
                  return {
                    id: testCase.id,
                    title: testCase.title,
                    type: testCase.type,
                    priority: testCase.priority,
                    status: testCase.status,
                    lastResult: lastResult(db, projectId, testCase.id),
                    lastRun: runDetails(testCase.id),
                    blockedBy: blocking ? defectDetails(blocking) : null,
                    defects: defectsOf(testCase.id),
                  };
                }),
            })),
        })),
      gaps: {
        failedOrBlocked: approvedCases.flatMap((testCase) => {
          const result = lastResult(db, projectId, testCase.id);
          if (result !== 'failed' && result !== 'blocked') return [];
          const blockedEntry = entriesFor(db, projectId, testCase.id).find(
            (entry) => entry.result === 'blocked',
          );
          const blocking = defects.find((defect) => defect.id === blockedEntry?.blocked?.defectId);
          return [
            {
              id: testCase.id,
              title: testCase.title,
              result,
              blockedBy:
                result === 'blocked' && blocking
                  ? { id: blocking.id, title: blocking.title, status: blocking.status }
                  : null,
            },
          ];
        }),
        scenariosWithoutTests: scenarios
          .filter(
            (scenario) =>
              scenario.status === 'approved' &&
              !testCases.some((testCase) => testCase.scenarioId === scenario.id),
          )
          .map((scenario) => ({ id: scenario.id, title: scenario.title })),
        notRun: approvedCases
          .filter((testCase) => lastResult(db, projectId, testCase.id) === 'not-run')
          .map((testCase) => ({ id: testCase.id, title: testCase.title })),
        pendingRequirements: requirements.filter((entry) => entry.status === 'pending-review')
          .length,
      },
    };
  }),
];
