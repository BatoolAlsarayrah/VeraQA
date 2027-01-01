import { useQuery } from '@tanstack/react-query';

import { Avatar } from '@/components/domain';

import { presenceQuery, type PresenceStatus } from '../api';

const labels: Record<PresenceStatus, string> = {
  available: 'Available',
  busy: 'Busy',
  away: 'Away',
  'do-not-disturb': 'Do not disturb',
  offline: 'Offline',
};

const dots: Record<PresenceStatus, string> = {
  available: 'bg-ok',
  busy: 'bg-bad',
  away: 'bg-warn',
  'do-not-disturb': 'bg-bad',
  offline: 'bg-text-3',
};

type Props = {
  projectId: string;
  userId: string;
  name: string;
  size?: 24 | 32 | 36 | 40;
};

export function PresenceAvatar({ projectId, userId, name, size = 32 }: Props) {
  const query = useQuery(presenceQuery(projectId));
  const status = query.data?.items.find((item) => item.id === userId)?.status;

  return (
    <span className="relative inline-flex h-fit shrink-0">
      <Avatar name={name} userId={userId} size={size} />
      {status && (
        <span
          title={labels[status]}
          aria-label={labels[status]}
          className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-surface ${dots[status]}`}
        />
      )}
    </span>
  );
}

export function PresenceLabel({ projectId, userId }: Pick<Props, 'projectId' | 'userId'>) {
  const query = useQuery(presenceQuery(projectId));
  const status = query.data?.items.find((item) => item.id === userId)?.status;
  return status ? <span className="text-micro text-text-2">{labels[status]}</span> : null;
}
