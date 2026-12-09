import type { RunTest } from '@/types';

import type { Source } from '../report';

type Props = {
  test: RunTest;
  source: Source;
};

export function ReportLinks({ test, source }: Props) {
  const ids = [test.requirement.id, test.scenario.id, test.testCase.id];

  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 rounded-control bg-sel px-3.5 py-2.5 text-body-sm text-text-2 transition-theme">
      <span className="sr-only">Linked to </span>
      {ids.map((id) => (
        <span key={id} className="font-mono text-text">
          {id}
        </span>
      ))}
      <span>
        <span className="font-mono text-text">{`Run ${String(test.run.number)}`}</span>
        {` step ${String(source.n)}${source.kind === 'blocked' ? ', blocked' : ''}`}
      </span>
    </p>
  );
}
