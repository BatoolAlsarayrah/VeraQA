import type { RunEntry } from '@/types';

export type Show = '' | 'not-run' | 'failed' | 'passed';

export const shows = (entries: RunEntry[]) => {
  const count = (test: (entry: RunEntry) => boolean) => String(entries.filter(test).length);
  return [
    { value: '' as const, label: `All ${String(entries.length)}` },
    {
      value: 'not-run' as const,
      label: `Not run ${count((entry) => entry.result === 'not-run')}`,
    },
    {
      value: 'failed' as const,
      label: `Failed or blocked ${count((entry) => entry.result === 'failed' || entry.result === 'blocked')}`,
    },
    { value: 'passed' as const, label: `Passed ${count((entry) => entry.result === 'passed')}` },
  ];
};

export function matches(entry: RunEntry, show: Show, who: string) {
  const person = who === 'none' ? !entry.assignee : !who || entry.assignee?.id === who;
  if (!person) return false;
  if (show === 'failed') return entry.result === 'failed' || entry.result === 'blocked';
  return !show || entry.result === show;
}
