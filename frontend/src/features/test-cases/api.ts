import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { keys, queryClient, request, startedJob } from '@/lib';
import {
  type Job,
  JobStart,
  list,
  type Priority,
  Run,
  RunSummary,
  TestCase,
  type TestCaseInput,
  TestCaseSummary,
} from '@/types';

export type TestCaseGeneration = Extract<Job, { kind: 'test-case-generation' }>;

const Approved = z.object({ approved: z.array(z.string()) });

const path = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/test-cases`;
const item = (projectId: string, id: string) => `${path(projectId)}/${encodeURIComponent(id)}`;

export const testCasesQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'test-cases'],
    queryFn: () => request(path(projectId), list(TestCaseSummary)),
  });

export const testCaseQuery = (projectId: string, id: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'test-cases', id],
    queryFn: () => request(item(projectId, id), TestCase),
  });

function update(
  projectId: string,
  id: string,
  change: (entry: TestCaseSummary) => TestCaseSummary,
) {
  queryClient.setQueryData(
    testCasesQuery(projectId).queryKey,
    (current) =>
      current && { items: current.items.map((entry) => (entry.id === id ? change(entry) : entry)) },
  );
}

function saved(projectId: string, testCase: TestCase) {
  queryClient.setQueryData(testCaseQuery(projectId, testCase.id).queryKey, testCase);
  update(projectId, testCase.id, () => TestCaseSummary.parse(testCase));
  void queryClient.invalidateQueries({
    queryKey: keys.project(projectId),
    predicate: (query) => query.queryKey[2] !== 'test-cases',
  });
  return testCase;
}

async function change(projectId: string, id: string, action: string, body?: unknown) {
  const testCase = await request(`${item(projectId, id)}/${action}`, TestCase, {
    method: 'POST',
    body,
  });
  return saved(projectId, testCase);
}

export async function editTestCase(
  projectId: string,
  id: string,
  input: TestCaseInput,
  priority?: Priority,
) {
  let testCase = await request(item(projectId, id), TestCase, { method: 'PATCH', body: input });
  if (priority && priority !== testCase.priority) {
    testCase = await request(`${item(projectId, id)}/priority`, TestCase, {
      method: 'PATCH',
      body: { priority },
    });
  }
  return saved(projectId, testCase);
}

export const approve = (projectId: string, id: string) => change(projectId, id, 'approve');

export const reject = (projectId: string, id: string, reason: string) =>
  change(projectId, id, 'reject', { reason });

export const returnToReview = (projectId: string, id: string) =>
  change(projectId, id, 'return-to-review');

export const approveAll = (projectId: string) =>
  request(`${path(projectId)}/approve-all`, Approved, { method: 'POST' });

export const markApproved = (projectId: string, id: string) =>
  update(projectId, id, (entry) => ({ ...entry, status: 'approved' }));

export const refresh = (projectId: string) =>
  queryClient.invalidateQueries({ queryKey: keys.project(projectId) });

const runs = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/runs`;

export const runsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'runs'],
    queryFn: () => request(runs(projectId), list(RunSummary)),
  });

export const runQuery = (projectId: string, number: number) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'runs', number],
    queryFn: () => request(`${runs(projectId)}/${String(number)}`, Run),
  });

export async function addToRun(projectId: string, number: number, testCaseIds: string[]) {
  const run = await request(`${runs(projectId)}/${String(number)}/entries`, Run, {
    method: 'POST',
    body: { testCaseIds },
  });
  queryClient.setQueryData(runQuery(projectId, number).queryKey, run);
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return run;
}

export async function generateTestCases(projectId: string) {
  const { jobId } = await request(`${path(projectId)}/generate`, JobStart, { method: 'POST' });
  return startedJob(projectId, 'test-case-generation', jobId);
}
