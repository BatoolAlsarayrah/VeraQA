import { queryOptions } from '@tanstack/react-query';

import { keys, request, startedJob } from '@/lib';
import { type Job, JobStart, TestCase } from '@/types';

export type TestCaseGeneration = Extract<Job, { kind: 'test-case-generation' }>;

const path = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/test-cases`;

export const testCaseQuery = (projectId: string, id: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'test-cases', id],
    queryFn: () => request(`${path(projectId)}/${encodeURIComponent(id)}`, TestCase),
  });

export async function generateTestCases(projectId: string) {
  const { jobId } = await request(`${path(projectId)}/generate`, JobStart, { method: 'POST' });
  return startedJob(projectId, 'test-case-generation', jobId);
}
