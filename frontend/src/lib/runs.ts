type Candidate = { number: number; status: 'active' | 'closed' };

export function currentRun<T extends Candidate>(runs: T[], size: (run: T) => number) {
  return runs
    .filter((run) => run.status === 'active')
    .toSorted((a, b) => size(b) - size(a) || b.number - a.number)[0];
}
