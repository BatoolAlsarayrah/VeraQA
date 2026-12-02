import { queryOptions } from '@tanstack/react-query';

import { keys, request, startedJob } from '@/lib';
import { type Job, JobStart, list, ScenarioSummary } from '@/types';

export type ScenarioGeneration = Extract<Job, { kind: 'scenario-generation' }>;

const path = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/scenarios`;

export const scenariosQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'scenarios'],
    queryFn: () => request(path(projectId), list(ScenarioSummary)),
  });

export async function generateScenarios(projectId: string) {
  const { jobId } = await request(`${path(projectId)}/generate`, JobStart, { method: 'POST' });
  return startedJob(projectId, 'scenario-generation', jobId);
}
