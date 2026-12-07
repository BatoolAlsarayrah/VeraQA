import type { RunEntry, TestResult } from '@/types';

export type Show = '' | 'not-run' | 'failed' | 'passed';

export function fits(result: TestResult, show: Show) {
  if (show === 'failed') return result === 'failed' || result === 'blocked';
  return !show || result === show;
}

export const shows = (results: TestResult[]) => {
  const count = (show: Show) => String(results.filter((result) => fits(result, show)).length);
  return [
    { value: '' as const, label: `All ${count('')}` },
    { value: 'not-run' as const, label: `Not run ${count('not-run')}` },
    { value: 'failed' as const, label: `Failed or blocked ${count('failed')}` },
    { value: 'passed' as const, label: `Passed ${count('passed')}` },
  ];
};

export const isShow = (value: string | null): value is Show =>
  shows([]).some((option) => option.value === value);

export function matches(entry: RunEntry, show: Show, who: string) {
  const person = who === 'none' ? !entry.assignee : !who || entry.assignee?.id === who;
  return person && fits(entry.result, show);
}
