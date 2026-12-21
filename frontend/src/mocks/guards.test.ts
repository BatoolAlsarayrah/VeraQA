import { describe, expect, it } from 'vitest';

import { HttpError, none, request } from '@/lib';
import { Session } from '@/types';

import { getDb } from './db';
import { mockServer } from './server';

mockServer();

const ECOM = 'e-commerce-portal-v2';
const CLINIC = 'clinic-booking-app';

function rules(projectId: string, change: Record<string, boolean>) {
  const project = getDb().projects.find((entry) => entry.id === projectId);
  if (project) project.settings.rules = { ...project.settings.rules, ...change };
}

function pending() {
  const { requirements, scenarios, testCases } = getDb();
  return [...requirements, ...scenarios, ...testCases].filter(
    (entry) => entry.projectId === ECOM && entry.status === 'pending-review',
  ).length;
}

async function refused(path: string, init: Parameters<typeof request>[2]) {
  const error: unknown = await request(path, none, init).catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(HttpError);
  return error as HttpError;
}

describe('review rules', () => {
  it.each(['requirements', 'scenarios', 'test-cases'])(
    'refuses %s approve-all while bulk approval is off',
    async (list) => {
      rules(ECOM, { bulkApproval: false });
      const before = pending();

      const error = await refused(`/projects/${ECOM}/${list}/approve-all`, { method: 'POST' });

      expect(error.status).toBe(403);
      expect(error.message).toBe(
        'Bulk approval is turned off in Project settings. Approve each item on its own.',
      );
      expect(pending()).toBe(before);
    },
  );

  it('lets approve-all through while bulk approval is on', async () => {
    const result = await request(`/projects/${ECOM}/scenarios/approve-all`, none, {
      method: 'POST',
    }).catch((reason: unknown) => reason);

    expect(result).not.toBeInstanceOf(HttpError);
  });

  it('leaves report and approve-all out of the session as the rules say', async () => {
    rules(ECOM, { bulkApproval: false });
    rules(CLINIC, { engineersReportDefects: false });

    const session = await request('/session', Session);
    const of = (id: string) =>
      session.memberships.find((entry) => entry.projectId === id)?.capabilities;

    expect(of(ECOM)).not.toContain('approve-all');
    expect(of(ECOM)).toContain('report');
    expect(of(CLINIC)).not.toContain('report');
    expect(of(CLINIC)).toContain('test');
  });

  it('refuses a QA engineer’s defect report while that rule is off', async () => {
    rules(CLINIC, { engineersReportDefects: false });

    const error = await refused(`/projects/${CLINIC}/defects`, {
      method: 'POST',
      body: {
        title: 'Double booking',
        severity: 'high',
        assigneeId: 'qays-kaled',
        steps: ['Book the same slot twice.'],
        expected: 'The second booking is refused.',
        actual: 'Both bookings go through.',
        environment: 'Staging, Chrome 130',
        testData: [],
        attachmentIds: [],
      },
    });

    expect(error.status).toBe(403);
    expect(error.message).toBe(
      'In this project, a QA lead reports defects. Ask your QA lead to report it.',
    );
  });
});
