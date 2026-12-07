import type { ResultCounts, RunSummary } from '@/types';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });

export const runName = ({ number, name }: Pick<RunSummary, 'number' | 'name'>) =>
  `Run ${String(number)} · ${name}`;

export function onDay(iso: string, now = Date.now()) {
  const at = new Date(iso);
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (at.toDateString() === today.toDateString()) return 'today';
  if (at.toDateString() === yesterday.toDateString()) return 'yesterday';
  return day.format(at);
}

export const total = ({ passed, failed, blocked, notRun }: ResultCounts) =>
  passed + failed + blocked + notRun;
