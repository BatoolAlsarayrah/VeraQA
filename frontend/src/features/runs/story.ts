import type { ChainLink } from '@/components/domain';
import { statuses } from '@/components/domain';
import type { DefectRef, outcome, RunTest } from '@/types';

const settled = new Set(['closed', 'invalid']);

type Live = {
  result: ReturnType<typeof outcome>;
  step: number | null;
  defect: DefectRef | null;
};

export function chain(test: RunTest, { result, step, defect }: Live): ChainLink[] {
  const label = `Run ${String(test.run.number)}`;
  const at = step ? ` at step ${String(step)}` : '';
  const run: ChainLink =
    result === 'passed'
      ? { label, state: 'Passed', mark: 'done', id: true }
      : result === 'failed'
        ? { label, state: `Failed${at}`, mark: 'failed', id: true }
        : result === 'blocked'
          ? { label, state: `Blocked${at}`, mark: 'blocked', id: true }
          : { label, state: 'Not run yet', mark: 'none', id: true };
  const bug: ChainLink = defect
    ? {
        label: defect.id,
        state: statuses[defect.status].label,
        mark: settled.has(defect.status) ? 'done' : 'failed',
        id: true,
      }
    : { label: 'Defect', state: 'Not reported yet', mark: 'none' };
  return [
    { label: test.requirement.id, state: 'Requirement', mark: 'done', id: true },
    { label: test.scenario.id, state: 'Scenario', mark: 'done', id: true },
    { label: test.testCase.id, state: 'Test case', mark: 'done', id: true },
    run,
    bug,
  ];
}
