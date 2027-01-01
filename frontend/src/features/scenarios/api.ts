import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { keys, queryClient, request, startedJob } from '@/lib';
import {
  type Job,
  JobStart,
  list,
  type Priority,
  Scenario,
  type ScenarioInput,
  ScenarioSummary,
} from '@/types';

export type ScenarioGeneration = Extract<Job, { kind: 'scenario-generation' }>;

const Approved = z.object({ approved: z.array(z.string()) });

const path = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/scenarios`;
const item = (projectId: string, id: string) => `${path(projectId)}/${encodeURIComponent(id)}`;

export const scenariosQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'scenarios'],
    queryFn: () => request(path(projectId), list(ScenarioSummary)),
  });

export const scenarioQuery = (projectId: string, id: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'scenarios', id],
    queryFn: () => request(item(projectId, id), Scenario),
  });

function update(
  projectId: string,
  id: string,
  change: (entry: ScenarioSummary) => ScenarioSummary,
) {
  queryClient.setQueryData(
    scenariosQuery(projectId).queryKey,
    (current) =>
      current && { items: current.items.map((entry) => (entry.id === id ? change(entry) : entry)) },
  );
}

function saved(projectId: string, scenario: Scenario) {
  queryClient.setQueryData(scenarioQuery(projectId, scenario.id).queryKey, scenario);
  update(projectId, scenario.id, () => ScenarioSummary.parse(scenario));
  void queryClient.invalidateQueries({
    queryKey: keys.project(projectId),
    predicate: (query) => query.queryKey[2] !== 'scenarios',
  });
  return scenario;
}

async function change(projectId: string, id: string, action: string, body?: unknown) {
  const scenario = await request(`${item(projectId, id)}/${action}`, Scenario, {
    method: 'POST',
    body,
  });
  return saved(projectId, scenario);
}

export async function editScenario(
  projectId: string,
  id: string,
  input: ScenarioInput,
  priority?: Priority,
) {
  let scenario = await request(item(projectId, id), Scenario, { method: 'PATCH', body: input });
  if (priority && priority !== scenario.priority) {
    scenario = await request(`${item(projectId, id)}/priority`, Scenario, {
      method: 'PATCH',
      body: { priority },
    });
  }
  return saved(projectId, scenario);
}

export async function createScenario(projectId: string, input: { requirementId: string; title: string; description: string; precondition: string | null; type: 'positive' | 'negative'; priority: Priority | null; testData: { label: string; value: string }[] }) {
  const scenario = await request(path(projectId), Scenario, { method: 'POST', body: input });
  return saved(projectId, scenario);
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

export async function generateScenarios(projectId: string) {
  const { jobId } = await request(`${path(projectId)}/generate`, JobStart, { method: 'POST' });
  return startedJob(projectId, 'scenario-generation', jobId);
}
