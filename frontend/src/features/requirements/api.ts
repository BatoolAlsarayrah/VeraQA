import { queryOptions, useQuery } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';

import { keys, onForgetSession, queryClient, request } from '@/lib';
import {
  Approved,
  Job,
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

export const jobQuery = (jobId: string) =>
  queryOptions({
    queryKey: keys.job(jobId),
    queryFn: () => request(`/jobs/${encodeURIComponent(jobId)}`, Job),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'queued' || status === 'running' ? 1000 : false;
    },
  });

export const activeJobsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'jobs', 'active'],
    queryFn: () => request(`${path(projectId)}/jobs`, list(Job), { query: { active: true } }),
    refetchInterval: 15_000,
  });

// The tab remembers the analysis it saw running, so the banner can still say "Analysis complete"
// after the job leaves the active list, until the person opens Requirements.
const KEY = 'veraqa-analysis';
const listeners = new Set<() => void>();

function read(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

let seen = read();

function write(next: Record<string, string>) {
  seen = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; the banner then forgets the analysis on reload.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

onForgetSession(() => write({}));

export function rememberAnalysis(projectId: string, jobId: string) {
  if (seen[projectId] !== jobId) write({ ...seen, [projectId]: jobId });
}

export function forgetAnalysis(projectId: string) {
  if (!(projectId in seen)) return;
  const { [projectId]: _, ...rest } = seen;
  write(rest);
}

export async function uploadSrs(projectId: string, files: File[]) {
  const form = new FormData();
  for (const file of files) form.append('files', file);
  const { jobId } = await request(`${path(projectId)}/srs`, JobStart, { method: 'POST', form });
  rememberAnalysis(projectId, jobId);
  return jobId;
}

export async function analyzeTyped(projectId: string, text: string) {
  const { jobId } = await request(`${path(projectId)}/requirements/typed`, JobStart, {
    method: 'POST',
    body: { text },
  });
  rememberAnalysis(projectId, jobId);
  return jobId;
}

export async function reanalyze(projectId: string, id: string) {
  const { jobId } = await request(`${item(projectId, id)}/reanalyze`, JobStart, {
    method: 'POST',
  });
  rememberAnalysis(projectId, jobId);
  void queryClient.invalidateQueries({ queryKey: activeJobsQuery(projectId).queryKey });
  return jobId;
}

export async function cancelJob(jobId: string) {
  const job = await request(`/jobs/${encodeURIComponent(jobId)}/cancel`, Job, { method: 'POST' });
  queryClient.setQueryData(keys.job(jobId), job);
  return job;
}

export function useAnalysisJob(projectId: string | undefined, enabled: boolean, pinned?: string) {
  const remembered = useSyncExternalStore(subscribe, () =>
    projectId ? seen[projectId] : undefined,
  );
  const active = useQuery({ ...activeJobsQuery(projectId ?? ''), enabled: enabled && !!projectId });
  const running = active.data?.items.find((job) => job.kind === 'analysis');
  const jobId = pinned ?? running?.id ?? remembered;
  const job = useQuery({ ...jobQuery(jobId ?? ''), enabled: enabled && !!jobId });
  const status = job.data?.status;

  useEffect(() => {
    if (projectId && running && running.id !== remembered) rememberAnalysis(projectId, running.id);
  }, [projectId, running, remembered]);

  useEffect(() => {
    if (status !== 'done' || !projectId) return;
    void queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
    void queryClient.invalidateQueries({ queryKey: keys.notifications(projectId) });
  }, [status, projectId]);

  const analysis = job.data?.kind === 'analysis' ? job.data : null;
  const pending = active.isPending || (!!jobId && job.isPending);
  return { analysis, pending: enabled && !!projectId && pending, missing: job.isError };
}

export function useAnalysis(projectId: string | undefined, enabled: boolean): Analysis | null {
  const { analysis } = useAnalysisJob(projectId, enabled);
  if (!analysis || analysis.status === 'cancelled' || analysis.status === 'failed') return null;
  return analysis;
}
