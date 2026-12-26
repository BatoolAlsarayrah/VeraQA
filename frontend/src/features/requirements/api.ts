import { queryOptions } from '@tanstack/react-query';

import { useJob } from '@/hooks';
import { keys, queryClient, request, startedJob } from '@/lib';
import {
  Approved,
  type Job,
  JobStart,
  list,
  type Priority,
  Requirement,
  type RequirementInput,
  RequirementSummary,
} from '@/types';

export type Analysis = Extract<Job, { kind: 'analysis' }>;

const path = (projectId: string) => `/projects/${encodeURIComponent(projectId)}`;

export const requirementsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'requirements'],
    queryFn: () => request(`${path(projectId)}/requirements`, list(RequirementSummary)),
  });

export const requirementQuery = (projectId: string, id: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'requirements', id],
    queryFn: () =>
      request(`${path(projectId)}/requirements/${encodeURIComponent(id)}`, Requirement),
  });

const item = (projectId: string, id: string) =>
  `${path(projectId)}/requirements/${encodeURIComponent(id)}`;

// The list changes at once, so the row moves to its new group while the counts refresh.
function saved(projectId: string, requirement: Requirement) {
  queryClient.setQueryData(requirementQuery(projectId, requirement.id).queryKey, requirement);
  queryClient.setQueryData(
    requirementsQuery(projectId).queryKey,
    (current) =>
      current && {
        items: current.items.map((entry) =>
          entry.id === requirement.id ? RequirementSummary.parse(requirement) : entry,
        ),
      },
  );
  void queryClient.invalidateQueries({
    queryKey: keys.project(projectId),
    predicate: (query) => query.queryKey[3] !== requirement.id,
  });
  return requirement;
}

async function change(projectId: string, id: string, action: string, body?: unknown) {
  const requirement = await request(`${item(projectId, id)}/${action}`, Requirement, {
    method: 'POST',
    body,
  });
  return saved(projectId, requirement);
}

export const approve = (projectId: string, id: string) => change(projectId, id, 'approve');

export const approveAll = (projectId: string) =>
  request(`${path(projectId)}/requirements/approve-all`, Approved, { method: 'POST' });

export function markApproved(projectId: string, id: string) {
  queryClient.setQueryData(
    requirementsQuery(projectId).queryKey,
    (current) =>
      current && {
        items: current.items.map((entry) =>
          entry.id === id ? { ...entry, status: 'approved' as const } : entry,
        ),
      },
  );
}

export const refresh = (projectId: string) =>
  queryClient.invalidateQueries({ queryKey: keys.project(projectId) });

export const reject = (projectId: string, id: string, reason: string) =>
  change(projectId, id, 'reject', { reason });

export const returnToReview = (projectId: string, id: string) =>
  change(projectId, id, 'return-to-review');

export const acceptRewrite = (projectId: string, id: string, text?: string) =>
  change(projectId, id, 'accept-rewrite', text === undefined ? undefined : { text });

export const resolveFinding = (projectId: string, id: string, n: number) =>
  change(projectId, id, `findings/${String(n)}/resolve`);

export async function setPriority(projectId: string, id: string, priority: Priority) {
  const requirement = await request(`${item(projectId, id)}/priority`, Requirement, {
    method: 'PATCH',
    body: { priority },
  });
  return saved(projectId, requirement);
}

export async function editRequirement(projectId: string, id: string, input: RequirementInput) {
  const requirement = await request(item(projectId, id), Requirement, {
    method: 'PATCH',
    body: input,
  });
  return saved(projectId, requirement);
}

export async function updateRequirementTitle(projectId: string, id: string, title: string) {
  const requirement = await request(`${item(projectId, id)}/title`, Requirement, {
    method: 'PATCH',
    body: { title },
  });
  return saved(projectId, requirement);
}

export async function uploadSrs(projectId: string, files: File[]) {
  const form = new FormData();
  for (const file of files) form.append('files[]', file);
  const { jobId } = await request(`${path(projectId)}/srs`, JobStart, { method: 'POST', form });
  return startedJob(projectId, 'analysis', jobId);
}

export async function analyzeTyped(projectId: string, text: string) {
  const { jobId } = await request(`${path(projectId)}/requirements/typed`, JobStart, {
    method: 'POST',
    body: { text },
  });
  return startedJob(projectId, 'analysis', jobId);
}

export async function reanalyze(projectId: string, id: string) {
  const { jobId } = await request(`${item(projectId, id)}/reanalyze`, JobStart, {
    method: 'POST',
  });
  return startedJob(projectId, 'analysis', jobId);
}

export function useAnalysisJob(projectId: string | undefined, enabled: boolean, pinned?: string) {
  const { job, pending, missing } = useJob(projectId, 'analysis', enabled, pinned);
  return { analysis: job, pending, missing };
}

export function useAnalysis(projectId: string | undefined, enabled: boolean): Analysis | null {
  const { analysis } = useAnalysisJob(projectId, enabled);
  if (!analysis || analysis.status === 'cancelled' || analysis.status === 'failed') return null;
  return analysis;
}
