import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Avatar } from '@/components/domain';
import { Panel, Select } from '@/components/ui';
import { useSession } from '@/hooks';
import { errorMessage } from '@/lib';

import { presenceQuery, type PresenceStatus,updatePresence } from '../api';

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

export function PresenceBar({ projectId }: { projectId: string }) {
  const { user } = useSession();
  const client = useQueryClient();
  const query = useQuery(presenceQuery(projectId));
  const current = query.data?.items.find((item) => item.id === user.id);
  const mutation = useMutation({
    mutationFn: (status: Exclude<PresenceStatus, 'offline'>) => updatePresence(projectId, status),
    onSuccess: (data) => client.setQueryData(presenceQuery(projectId).queryKey, data),
  });

  return (
    <Panel className="gap-3 p-3 tablet:px-4 tablet:py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-label font-semibold text-text">Team availability</h2>
          <p className="mt-0.5 text-caption text-text-2">Members active in VeraQA appear online for five minutes after their last activity.</p>
        </div>
        <label htmlFor="presence-status" className="flex items-center gap-2 text-caption text-text-2">
          Your status
          <Select
            id="presence-status"
            aria-label="Your availability status"
            value={current?.status === 'offline' ? 'available' : current?.status ?? 'available'}
            disabled={mutation.isPending || query.isPending}
            onChange={(event) => mutation.mutate(event.currentTarget.value as Exclude<PresenceStatus, 'offline'>)}
          >
            <option value="available">Available</option>
            <option value="busy">Busy</option>
            <option value="away">Away</option>
            <option value="do-not-disturb">Do not disturb</option>
          </Select>
        </label>
      </div>
      {query.isError && <p role="alert" className="text-caption text-bad">{errorMessage(query.error)}</p>}
      {mutation.isError && <p role="alert" className="text-caption text-bad">{errorMessage(mutation.error)}</p>}
      <div className="flex gap-3 overflow-x-auto pb-1" aria-label="Project member availability">
        {query.data?.items.map((member) => (
          <div key={member.id} className="flex min-w-0 shrink-0 items-center gap-2 rounded-control border border-border bg-surface px-2.5 py-2">
            <span className="relative inline-flex">
              <Avatar name={member.name} userId={member.id} size={32} />
              <span className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-surface ${dots[member.status]}`} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="max-w-36 truncate text-label font-semibold text-text">{member.id === user.id ? `${member.name} (you)` : member.name}</span>
              <span className="text-micro text-text-2">{labels[member.status]}</span>
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
