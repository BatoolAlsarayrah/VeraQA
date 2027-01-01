import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { keys, queryClient, request } from '@/lib';
import { list, type ResultInput, Run, type RunInput, RunSummary, RunTest, Step } from '@/types';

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
  return saved(projectId, run);
}

async function saved(projectId: string, run: Run) {
  queryClient.setQueryData(runQuery(projectId, run.number).queryKey, run);
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return run;
}

export async function reassign(
  projectId: string,
  number: number,
  testCaseId: string,
  assigneeId: string | null,
) {
  const run = await request(
    `${runs(projectId)}/${String(number)}/entries/${encodeURIComponent(testCaseId)}`,
    Run,
    { method: 'PATCH', body: { assigneeId } },
  );
  return saved(projectId, run);
}

export async function closeRun(projectId: string, number: number) {
  const run = await request(`${runs(projectId)}/${String(number)}`, Run, {
    method: 'PATCH',
    body: { status: 'closed' },
  });
  return saved(projectId, run);
}

export async function startRun(projectId: string, input: RunInput) {
  const run = await request(runs(projectId), Run, { method: 'POST', body: input });
  return saved(projectId, run);
}

const test = (projectId: string, number: number, testCaseId: string) =>
  `${runs(projectId)}/${String(number)}/tests/${encodeURIComponent(testCaseId)}`;

const SavedSteps = z.object({ steps: z.array(Step).min(1) });

export async function updateRunTestSteps(
  projectId: string,
  number: number,
  testCaseId: string,
  steps: Pick<Step, 'action' | 'expected'>[],
) {
  const saved = await request(`${test(projectId, number, testCaseId)}/steps`, SavedSteps, {
    method: 'PATCH',
    body: { steps },
  });
  queryClient.setQueryData(runTestQuery(projectId, number, testCaseId).queryKey, (current) =>
    current ? {
      ...current,
      testCase: { ...current.testCase, steps: saved.steps },
      steps: saved.steps.map(({ n }) => ({ n, result: 'not-run' as const, actual: null })),
      result: 'not-run' as const,
      blocked: null,
      defect: null,
      recordedBy: null,
      recordedAt: null,
    } : current,
  );
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return saved.steps;
}

export const runTestQuery = (projectId: string, number: number, testCaseId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'runs', number, testCaseId],
    queryFn: () => request(test(projectId, number, testCaseId), RunTest),
  });

export async function saveResult(
  projectId: string,
  number: number,
  testCaseId: string,
  input: ResultInput,
) {
  const result = await request(`${test(projectId, number, testCaseId)}/result`, RunTest, {
    method: 'PUT',
    body: input,
  });
  queryClient.setQueryData(runTestQuery(projectId, number, testCaseId).queryKey, result);
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return result;
}
