import { useState } from 'react';

import { Icon } from '@/components/domain';
import { errorMessage } from '@/lib';
import { Priority } from '@/types';

import { setPriority } from '../api';

type Props = {
  projectId: string;
  id: string;
  value: Priority | null;
};

const labels: Record<Priority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export function PrioritySelect({ projectId, id, value }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(next: string) {
    const priority = Priority.safeParse(next).data;
    if (!priority) return;
    setBusy(true);
    setError(null);
    try {
      await setPriority(projectId, id, priority);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="flex flex-col gap-1">
      <span className="relative inline-flex self-start">
        <select
          aria-label={`Priority of ${id}`}
          aria-busy={busy}
          value={value ?? ''}
          onChange={(event) => void change(event.target.value)}
          className="min-h-8 cursor-pointer appearance-none rounded-control border border-border-2 bg-surface py-1 pr-7 pl-2.5 text-body-sm font-medium text-text transition-theme hover:border-text-3"
        >
          {!value && (
            <option value="" disabled>
              Not set
            </option>
          )}
          {Priority.options.map((level) => (
            <option key={level} value={level}>
              {labels[level]}
            </option>
          ))}
        </select>
        <Icon
          name="caret-up-down"
          size={16}
          className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-text-3"
        />
      </span>
      {error && (
        <span role="alert" className="text-caption font-normal text-bad">
          {error}
        </span>
      )}
    </span>
  );
}
