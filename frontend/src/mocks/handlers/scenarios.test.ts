import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { request } from '@/lib';
import { Job, JobStart, list, Scenario, ScenarioSummary } from '@/types';

import { draftScenarios, vagueReason } from '../ai';
import { setFlags } from '../api';
import type { RequirementRecord } from '../db';
import { getDb } from '../db';
import { mockServer } from '../server';

mockServer();

const BASE = '/projects/e-commerce-portal-v2/scenarios';
const CLINIC = '/projects/clinic-booking-app/scenarios';
const post = (path: string, body?: unknown) =>
  request(`${BASE}/${path}`, Scenario, { method: 'POST', body });

describe('scenario lists', () => {
  it('lists scenarios with their requirement and test cases', async () => {
    const all = await request(BASE, list(ScenarioSummary));
    const lock = await request(BASE, list(ScenarioSummary), { query: { requirement: 'REQ-014' } });
    const pending = await request(BASE, list(ScenarioSummary), {
      query: { status: 'pending-review' },
    });

    expect(all.items).toHaveLength(13);
    expect(lock.items.map((entry) => entry.id)).toEqual(['SC-007', 'SC-008', 'SC-009']);
    expect(pending.items.map((entry) => entry.id)).toEqual(['SC-004', 'SC-009']);
    expect(lock.items[0]?.testCases.map((entry) => [entry.id, entry.lastResult])).toEqual([
      ['TC-031', 'failed'],
      ['TC-032', 'passed'],
      ['TC-034', 'passed'],
    ]);
  });

  it('shows the test data and where the scenario came from', async () => {
    const scenario = await request(`${BASE}/SC-007`, Scenario);

    expect(scenario.requirement).toEqual({
      id: 'REQ-014',
      title: 'Lock the account for 15 minutes after 5 failed logins',
    });
    expect(scenario.testData).toHaveLength(3);
    expect(scenario.origin).toBe('ai');
  });

  it('says where each test case last ran and which defects it raised', async () => {
    const scenario = await request(`${BASE}/SC-007`, Scenario);
    const [failed, passed] = scenario.testCases;

    expect(failed).toMatchObject({ id: 'TC-031', lastResult: 'failed' });
    expect(failed?.lastRun).toMatchObject({ number: 12, step: 3 });
    expect(failed?.defects.map((defect) => defect.id)).toContain('BUG-007');
    expect(passed?.lastRun?.step ?? null).toBeNull();
  });

  it('refuses scenarios to a developer', async () => {
    await expect(
      request('/projects/payments-api/scenarios', list(ScenarioSummary)),
    ).rejects.toMatchObject({ status: 403 });
  });
});

describe('reviewing scenarios', () => {
  it('approves, and needs a reason to reject', async () => {
    await expect(post('SC-009/approve')).resolves.toMatchObject({ status: 'approved' });
    await expect(post('SC-004/reject', { reason: '' })).rejects.toMatchObject({ status: 422 });
    await expect(
      post('SC-004/reject', { reason: 'The sign-in page already offers this.' }),
    ).resolves.toMatchObject({ status: 'rejected' });
  });

  it('won’t reject a scenario that approved test cases are built on', async () => {
    await expect(post('SC-007/reject', { reason: 'Covered elsewhere.' })).rejects.toMatchObject({
      status: 409,
    });
  });

  it('returns a decided scenario to review, unless approved test cases are built on it', async () => {
    await post('SC-004/reject', { reason: 'The sign-in page already offers this.' });

    await expect(post('SC-004/return-to-review')).resolves.toMatchObject({
      status: 'pending-review',
      rejectionReason: null,
    });
    await expect(post('SC-004/return-to-review')).rejects.toMatchObject({ status: 409 });
    await expect(post('SC-007/return-to-review')).rejects.toMatchObject({ status: 409 });
  });

  it('approves every pending scenario at once', async () => {
    const result = await request(
      `${BASE}/approve-all`,
      z.object({ approved: z.array(z.string()) }),
      {
        method: 'POST',
      },
    );

    expect(result.approved).toEqual(['SC-004', 'SC-009']);
  });

  it('lets a QA engineer edit a draft, but not an approved scenario', async () => {
    getDb().signedIn = 'batool-hani';
    const body = {
      title: 'Move an appointment to a free slot',
      description: 'A patient moves an appointment to another free slot with the same doctor.',
      precondition: 'The patient has an appointment in 3 days.',
      type: 'positive',
      testData: [],
    };

    await expect(
      request(`${CLINIC}/SC-006`, Scenario, { method: 'PATCH', body }),
    ).resolves.toMatchObject({ title: 'Move an appointment to a free slot' });
    await expect(
      request(`${CLINIC}/SC-001`, Scenario, { method: 'PATCH', body }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it('lets a QA lead add test data to an approved scenario, which stays approved', async () => {
    const scenario = await request(`${BASE}/SC-002`, Scenario, {
      method: 'PATCH',
      body: {
        title: 'Refuse an email that is already registered',
        description: 'Registering again with an email that already has an account is refused.',
        precondition: 'An account is already registered with the email used.',
        type: 'negative',
        testData: [{ label: 'Registered email', value: 'taken@shop.com' }],
      },
    });

    expect(scenario).toMatchObject({ status: 'approved', testData: [{ value: 'taken@shop.com' }] });
  });
});

describe('scenario generation', () => {
  it('generates scenarios once when approved requirements contain duplicate text', async () => {
    const db = getDb();
    const original = db.requirements.find(
      (entry) =>
        entry.projectId === 'e-commerce-portal-v2' &&
        entry.status === 'approved' &&
        !db.scenarios.some(
          (scenario) =>
            scenario.projectId === entry.projectId &&
            scenario.requirementId === entry.id &&
            scenario.status !== 'rejected',
        ),
    );
    if (!original) throw new Error('Expected an uncovered approved requirement');
    db.requirements.push({ ...original, id: 'REQ-099', title: `${original.title} (duplicate)` });

    const { jobId } = await request(`${BASE}/generate`, JobStart, { method: 'POST' });
    const job = await request(`/jobs/${jobId}`, Job);

    if (job.kind !== 'scenario-generation') throw new Error('Expected a scenario generation job');
    expect(job.result?.duplicates).toBe(1);
    expect(job.result?.groups.filter((group) => group.requirement.id === original.id)).toHaveLength(
      1,
    );
    expect(job.result?.groups.some((group) => group.requirement.id === 'REQ-099')).toBe(false);
  });

  it('drafts one specific scenario for each Arabic authentication requirement', () => {
    const requirement = (text: string) =>
      ({ id: 'REQ-AUTH', title: text, text, type: 'functional' }) as unknown as RequirementRecord;

    const login = draftScenarios(
      requirement(
        'يجب أن يسمح النظام للمستخدمين بتسجيل الدخول باستخدام البريد الإلكتروني وكلمة المرور.',
      ),
    );
    expect(login).toHaveLength(1);
    expect(login[0]).toMatchObject({
      type: 'positive',
      title: 'تسجيل الدخول ببريد إلكتروني وكلمة مرور صحيحة',
    });
    expect(login[0]?.description).toContain('يسمح النظام للمستخدم بتسجيل الدخول');

    const recovery = draftScenarios(
      requirement('يجب أن يتيح النظام للمستخدم استعادة كلمة المرور عن طريق البريد الإلكتروني.'),
    );
    expect(recovery).toHaveLength(1);
    expect(recovery[0]).toMatchObject({
      type: 'positive',
      title: 'استعادة كلمة المرور عبر البريد الإلكتروني',
    });

    const invalid = draftScenarios(
      requirement('يجب أن يعرض النظام رسالة خطأ عند إدخال بيانات اعتماد غير صالحة.'),
    );
    expect(invalid).toHaveLength(1);
    expect(invalid[0]).toMatchObject({
      type: 'negative',
      title: 'إظهار رسالة خطأ عند إدخال بيانات اعتماد غير صالحة',
    });
    expect(invalid[0]?.description).toContain('يعرض النظام رسالة خطأ');
    expect(invalid[0]?.title).not.toContain('Refuse what isn’t allowed');
  });

  it('flags vague Arabic and English claims and targets restricted actions specifically', () => {
    const requirement = (text: string) =>
      ({ id: 'REQ-VAGUE', title: text, text, type: 'functional' }) as unknown as RequirementRecord;

    const arabic = vagueReason(requirement('يجب أن يعمل النظام بسرعة وبشكل آمن.'));
    const english = vagueReason(requirement('The system shall show relevant results quickly.'));
    expect(arabic).toContain('غامض وغير قابل للاختبار');
    expect(english).toContain('Too vague to test');

    const restricted = draftScenarios(
      requirement(
        'The system shall prevent users from performing actions they are not allowed to perform.',
      ),
    );
    expect(restricted).toHaveLength(1);
    expect(restricted[0]).toMatchObject({
      type: 'negative',
      title: 'Block an action the user is not allowed to perform',
    });
    expect(restricted[0]?.description).toContain('Attempt the restricted action');

    const restrictedArabic = draftScenarios(
      requirement('يجب أن يمنع النظام المستخدمين من تنفيذ الإجراءات التي لا يُسمح لهم بها.'),
    );
    expect(restrictedArabic).toHaveLength(1);
    expect(restrictedArabic[0]).toMatchObject({
      type: 'negative',
      title: 'منع المستخدم من تنفيذ إجراء غير مسموح',
    });
    expect(restrictedArabic[0]?.description).toContain('حاول تنفيذ الإجراء المقيّد');
  });

  it('drafts scenarios for approved requirements that have none, and names the vague ones', async () => {
    const { jobId } = await request(`${BASE}/generate`, JobStart, { method: 'POST' });
    const job = await request(`/jobs/${jobId}`, Job);

    if (job.kind !== 'scenario-generation') throw new Error('Expected a scenario generation job');
    expect(job.status).toBe('done');
    expect(job.result).toMatchObject({ read: 14, covered: 12, drafted: 12 });
    expect(job.result?.tooVague.map((entry) => entry.requirement.id)).toEqual([
      'REQ-021',
      'REQ-022',
    ]);
    expect(job.items.find((item) => item.id === 'REQ-001')).toMatchObject({
      progress: 'done',
      drafted: 1,
    });

    const drafts = await request(BASE, list(ScenarioSummary), {
      query: { requirement: 'REQ-001' },
    });
    expect(drafts.items).toMatchObject([
      { id: 'SC-014', status: 'pending-review', origin: 'ai', type: 'positive' },
    ]);
    expect(getDb().notifications[0]?.title).toBe('12 scenario drafts are ready for review');
  });

  it('allows regeneration after all drafts for a requirement are rejected', async () => {
    const { jobId } = await request(`${BASE}/generate`, JobStart, { method: 'POST' });
    await request(`/jobs/${jobId}`, Job);
    await post('SC-014/reject', { reason: 'Replace this draft with a revised scenario.' });

    const next = await request(`${BASE}/generate`, JobStart, { method: 'POST' });
    const job = await request(`/jobs/${next.jobId}`, Job);

    if (job.kind !== 'scenario-generation') throw new Error('Expected a scenario generation job');
    expect(job.result).toMatchObject({ read: 3, covered: 1, drafted: 1 });
    expect(job.items.find((item) => item.id === 'REQ-001')).toMatchObject({ drafted: 1 });
  });

  it('runs one generation at a time', async () => {
    setFlags({ instantJobs: false });
    await request(`${BASE}/generate`, JobStart, { method: 'POST' });

    await expect(request(`${BASE}/generate`, JobStart, { method: 'POST' })).rejects.toMatchObject({
      status: 409,
    });
  });

  it('is only for people who can approve', async () => {
    await expect(request(`${CLINIC}/generate`, JobStart, { method: 'POST' })).rejects.toMatchObject(
      { status: 403 },
    );
  });
});
