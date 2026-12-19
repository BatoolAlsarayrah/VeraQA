import { Panel } from '@/components/ui';
import type { Report } from '@/types';

import { percent } from '../share';
import { Legend, Stack } from './Stack';

type Run = Report['runs'][number];

const results = [
  { key: 'passed', label: 'Passed', color: 'bg-ok-fill' },
  { key: 'failed', label: 'Failed', color: 'bg-bad-fill' },
  { key: 'blocked', label: 'Blocked', color: 'bg-warn-fill' },
  { key: 'notRun', label: 'Not run', color: 'bg-neutral-bg' },
] as const;

function passRate(run: Run) {
  const rate = percent(run.passed, run.passed + run.failed + run.blocked);
  return rate === null ? '—' : `${String(rate)}%`;
}

export function RunsChart({ runs }: { runs: Run[] }) {
  return (
    <Panel
      title="Test results by run"
      description="Pass rate counts only tests that were run."
      actions={<Legend parts={[...results]} />}
    >
      {runs.length === 0 ? (
        <p className="text-text-2">No runs in this period.</p>
      ) : (
        <>
          <div className="sr-only">
            <table>
              <caption>Test results by run</caption>
              <thead>
                <tr>
                  <th scope="col">Run</th>
                  {results.map((result) => (
                    <th key={result.key} scope="col">
                      {result.label}
                    </th>
                  ))}
                  <th scope="col">Pass rate</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.number}>
                    <th scope="row">{`Run ${String(run.number)}`}</th>
                    {results.map((result) => (
                      <td key={result.key}>{run[result.key]}</td>
                    ))}
                    <td>{passRate(run)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div
            aria-hidden="true"
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3"
          >
            {runs.map((run) => (
              <div key={run.number} className="contents">
                <span className="text-id text-text-2">{`Run ${String(run.number)}`}</span>
                <Stack
                  className="h-3.5"
                  parts={results.map((result) => ({ ...result, value: run[result.key] }))}
                />
                <span className="text-right text-label text-text tabular-nums">
                  {passRate(run)}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}
