import { useQuery } from '@tanstack/react-query';

import {
  notificationPath,
  notificationsQuery,
  useReadNotification,
} from '@/features/notifications';
import { countsQuery } from '@/features/projects';
import { useJob } from '@/hooks';
import { when } from '@/lib';
import type { Job } from '@/types';

function shown(job: Job | null) {
  return job && job.status !== 'failed' && job.status !== 'cancelled' ? job : null;
}

export function useShell(projectId: string, canUpload: boolean, canApprove: boolean) {
  const counts = useQuery(countsQuery(projectId));
  const notifications = useQuery(notificationsQuery(projectId));
  const read = useReadNotification(projectId);
  const analysis = useJob(projectId, 'analysis', canUpload).job;
  const scenarios = useJob(projectId, 'scenario-generation', canApprove).job;
  const testCases = useJob(projectId, 'test-case-generation', canApprove).job;
  const now = notifications.dataUpdatedAt;

  return {
    counts: counts.data,
    notificationsReady: notifications.isSuccess,
    notices: (notifications.data?.items ?? []).map((entry) => ({
      id: entry.id,
      title: entry.title,
      detail: entry.detail,
      time: when(entry.at, now),
      to: notificationPath(projectId, entry.target),
      unread: entry.unread,
      targetType: entry.target.type,
      actorName: entry.actor.type === 'person' ? entry.actor.name : 'VeraQA',
    })),
    onOpen: (id: string) => read.mutate(id),
    jobs: [analysis, scenarios, testCases].map(shown).filter((job) => job !== null),
  };
}
