import { queryOptions } from '@tanstack/react-query';

import { Job, type JobKind, list } from '@/types';

import { request } from './api-client';
import { keys, queryClient } from './query';
import { onForgetSession } from './session';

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
    queryFn: () =>
      request(`/projects/${encodeURIComponent(projectId)}/jobs`, list(Job), {
        query: { active: true },
      }),
    refetchInterval: 15_000,
  });

export async function cancelJob(jobId: string) {
  const job = await request(`/jobs/${encodeURIComponent(jobId)}/cancel`, Job, { method: 'POST' });
  queryClient.setQueryData(keys.job(jobId), job);
  return job;
}

// The tab remembers the last job of each kind it saw, so the banner can still say the job finished
// after it leaves the active list, until the person opens the page for its results.
type Seen = Record<string, Partial<Record<JobKind, string>>>;

const KEY = 'veraqa-jobs';
const listeners = new Set<() => void>();

function read(): Seen {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Seen;
  } catch {
    return {};
  }
}

let seen = read();

function write(next: Seen) {
  seen = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked; the banner then forgets the job on reload.
  }
  listeners.forEach((listener) => listener());
}

onForgetSession(() => write({}));

export function subscribeJobs(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function seenJob(projectId: string, kind: JobKind) {
  return seen[projectId]?.[kind];
}

export function rememberJob(projectId: string, kind: JobKind, jobId: string) {
  if (seenJob(projectId, kind) !== jobId) {
    write({ ...seen, [projectId]: { ...seen[projectId], [kind]: jobId } });
  }
}

export function forgetJob(projectId: string, kind: JobKind) {
  if (!seenJob(projectId, kind)) return;
  const { [kind]: _, ...rest } = seen[projectId] ?? {};
  write({ ...seen, [projectId]: rest });
}

export function startedJob(projectId: string, kind: JobKind, jobId: string) {
  rememberJob(projectId, kind, jobId);
  void queryClient.invalidateQueries({ queryKey: activeJobsQuery(projectId).queryKey });
  return jobId;
}
