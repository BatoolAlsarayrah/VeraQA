import { IdTag, StatusBadge } from '@/components/domain';
import { LinkButton } from '@/components/ui';
import { paths } from '@/lib';
import type { Person, RunEntry } from '@/types';

import { Reassign } from './Reassign';

type Props = {
  projectId: string;
  run: number;
  entry: RunEntry;
  active: boolean;
  canTest: boolean;
  people?: Person[];
};

function action(entry: RunEntry, active: boolean) {
  if (active && entry.readyToRunAgain) return { label: 'Run again', primary: true };
  if (entry.result !== 'not-run') return { label: 'Open result', primary: false };
  if (active) return { label: 'Run test', primary: true };
  return null;
}

export function RunRow({ projectId, run, entry, active, canTest, people }: Props) {
  const { testCase, scenario, assignee, result, blocked, readyToRunAgain } = entry;
  const next = canTest ? action(entry, active) : null;

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-t border-border px-4 py-3 @min-[46rem]:grid-cols-[minmax(0,1fr)_5.5rem_11rem_11rem_7.5rem] @min-[46rem]:px-6">
      <div className="min-w-0">
        <IdTag>{testCase.id}</IdTag>
        <p className="text-body text-text">{testCase.title}</p>
      </div>
      <IdTag className="@max-[46rem]:hidden">{scenario.id}</IdTag>
      {people ? (
        <div className="flex min-w-0 flex-col gap-1.5 @max-[46rem]:col-start-1">
          <IdTag className="@min-[46rem]:hidden">{scenario.id}</IdTag>
          <Reassign projectId={projectId} run={run} entry={entry} people={people} />
        </div>
      ) : (
        <span className="text-body text-text @max-[46rem]:col-start-1 @max-[46rem]:text-body-sm @max-[46rem]:text-text-2">
          <span className="@min-[46rem]:hidden">
            <span className="text-id">{scenario.id}</span>
            {' · '}
          </span>
          {assignee?.name ?? 'Unassigned'}
        </span>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 @max-[46rem]:col-start-2 @max-[46rem]:row-start-1 @max-[46rem]:justify-end @max-[46rem]:self-start">
        <StatusBadge status={result} />
        {blocked?.defect && (
          <span className="text-body-sm font-semibold text-text">
            by <span className="text-id">{blocked.defect.id}</span>
          </span>
        )}
        {readyToRunAgain && (
          <span className="basis-full text-body-sm text-text-2 @max-[46rem]:text-right">
            Ready to run again
          </span>
        )}
      </div>
      {next ? (
        <LinkButton
          to={paths.runTest(projectId, String(run), testCase.id)}
          size="sm"
          variant={next.primary ? 'primary' : 'secondary'}
          aria-label={`${next.label} ${testCase.id}`}
          className="justify-self-end @max-[46rem]:col-start-2 @max-[46rem]:self-end"
        >
          {next.label}
        </LinkButton>
      ) : (
        <span className="@max-[46rem]:hidden" />
      )}
    </li>
  );
}
