import type { Person, RunEntry } from '@/types';

import { RunRow } from './RunRow';

type Props = {
  projectId: string;
  run: number;
  entries: RunEntry[];
  active: boolean;
  canTest: boolean;
  people?: Person[];
};

export function RunTable({ projectId, run, entries, active, canTest, people }: Props) {
  return (
    <section
      aria-label={`Tests in Run ${String(run)}`}
      className="@container overflow-clip rounded-panel border border-border bg-surface transition-theme"
    >
      <div
        aria-hidden="true"
        className="hidden grid-cols-[minmax(0,1fr)_5.5rem_11rem_11rem_7.5rem] gap-x-4 px-6 py-2.5 text-caption font-semibold text-text @min-[46rem]:grid"
      >
        <span>Test case</span>
        <span>Scenario</span>
        <span>Assigned to</span>
        <span>Result</span>
      </div>
      <ul className="[&>li:first-child]:@max-[46rem]:border-t-0">
        {entries.map((entry) => (
          <RunRow
            key={entry.testCase.id}
            projectId={projectId}
            run={run}
            entry={entry}
            active={active}
            canTest={canTest}
            people={people}
          />
        ))}
      </ul>
    </section>
  );
}
