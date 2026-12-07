import type { RunEntry } from '@/types';

export function nextTest(entries: RunEntry[], me: string, current: string) {
  const mine = entries.filter(
    (entry) => entry.assignee?.id === me && entry.testCase.id !== current,
  );
  const next =
    mine.find((entry) => entry.result === 'not-run') ?? mine.find((entry) => entry.readyToRunAgain);
  return next?.testCase.id ?? null;
}
