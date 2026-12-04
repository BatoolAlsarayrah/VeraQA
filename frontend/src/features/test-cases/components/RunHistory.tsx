import { Link } from 'react-router';

import { IdTag, StatusBadge } from '@/components/domain';
import { paths, when } from '@/lib';
import type { TestCase } from '@/types';

type Props = {
  projectId: string;
  testCase: TestCase;
};

export function RunHistory({ projectId, testCase }: Props) {
  const { runs, defects } = testCase;

  return (
    <>
      {runs.length > 0 && (
        <section className="@container flex flex-col gap-2 border-t border-border pt-5">
          <h3 className="text-body-strong text-text">Run history</h3>
          <ul className="flex flex-col">
            {runs.map((run) => (
              <li
                key={run.number}
                className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-1.5 text-body-sm @min-[36rem]:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,9rem)_minmax(0,auto)]"
              >
                <Link
                  to={paths.run(projectId, String(run.number))}
                  aria-label={`Run ${String(run.number)} · ${run.name}`}
                  className="text-id font-medium text-primary no-underline hover:underline"
                >
                  {`Run ${String(run.number)}`}
                </Link>
                <span className="flex items-center gap-3 text-text-2">
                  <StatusBadge status={run.result} />
                  {run.failedStep && `at step ${String(run.failedStep)}`}
                </span>
                <span className="text-text-2 @max-[36rem]:col-start-2">
                  {run.at ? when(run.at) : 'Not run yet'}
                  {run.ranBy && (
                    <span className="@min-[36rem]:hidden">{` · ${run.ranBy.name}`}</span>
                  )}
                </span>
                {run.ranBy && (
                  <span className="hidden text-right text-text-2 @min-[36rem]:block">
                    {run.ranBy.name}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {defects.length > 0 && (
        <section className="flex flex-col gap-2 border-t border-border pt-5">
          <h3 className="text-body-strong text-text">Defects raised from it</h3>
          <ul className="flex flex-col gap-1.5">
            {defects.map((defect) => (
              <li
                key={defect.id}
                className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-baseline gap-x-4 text-body-sm"
              >
                <IdTag to={paths.defect(projectId, defect.id)}>{defect.id}</IdTag>
                <span className="text-text">{defect.title}</span>
                <StatusBadge status={defect.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
