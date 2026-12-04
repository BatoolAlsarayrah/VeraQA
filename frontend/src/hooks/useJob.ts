import { useQuery } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';

import {
  activeJobsQuery,
  jobQuery,
  keys,
  queryClient,
  rememberJob,
  seenJob,
  subscribeJobs,
} from '@/lib';
import type { Job, JobKind } from '@/types';

export function useJob<K extends JobKind>(
  projectId: string | undefined,
  kind: K,
  enabled: boolean,
  pinned?: string,
) {
  const remembered = useSyncExternalStore(subscribeJobs, () =>
    projectId ? seenJob(projectId, kind) : undefined,
  );
  const on = enabled && !!projectId;
  const active = useQuery({ ...activeJobsQuery(projectId ?? ''), enabled: on });
  const running = active.data?.items.find((job) => job.kind === kind);
  const jobId = pinned ?? running?.id ?? remembered;
  const query = useQuery({ ...jobQuery(jobId ?? ''), enabled: on && !!jobId });
  const status = query.data?.status;

  useEffect(() => {
    if (projectId && running && running.id !== remembered) rememberJob(projectId, kind, running.id);
  }, [projectId, kind, running, remembered]);

  useEffect(() => {
    if (status !== 'done' || !projectId) return;
    void queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
    void queryClient.invalidateQueries({ queryKey: keys.notifications(projectId) });
  }, [status, projectId]);

  const job = query.data?.kind === kind ? (query.data as Extract<Job, { kind: K }>) : null;
  const pending = active.isPending || (!!jobId && query.isPending);
  return { job, pending: on && pending, missing: query.isError };
}
