import { type ChainLink, statuses } from '@/components/domain';
import type { TestCase } from '@/types';

const own: Record<TestCase['status'], ChainLink['mark']> = {
  'pending-review': 'draft',
  approved: 'done',
  rejected: 'stopped',
};

function lastRun({ status, runs }: TestCase): ChainLink {
  const run = runs.find((entry) => entry.result !== 'not-run') ?? runs[0];
  if (!run) {
    const state = status === 'approved' ? 'Not in a run yet' : 'Waiting for approval';
    return { label: 'No run yet', state, mark: 'none' };
  }
  const label = `Run ${String(run.number)}`;
  if (run.result === 'not-run') return { label, state: 'Not run yet', mark: 'none', id: true };
  if (run.result === 'passed') return { label, state: 'Passed', mark: 'done', id: true };
  const at = run.failedStep ? ` at step ${String(run.failedStep)}` : '';
  return { label, state: `${statuses[run.result].label}${at}`, mark: 'stopped', id: true };
}

const settled = new Set(['closed', 'invalid']);

function defects({ defects }: TestCase): ChainLink {
  const defect = defects.find((entry) => !settled.has(entry.status)) ?? defects[0];
  if (!defect) return { label: 'Defects', state: 'None', mark: 'none' };
  const more = defects.length > 1 ? `, ${String(defects.length - 1)} more` : '';
  return {
    label: defect.id,
    state: `${statuses[defect.status].label}${more}`,
    mark: settled.has(defect.status) ? 'done' : 'stopped',
    id: true,
  };
}

export function chain(testCase: TestCase): ChainLink[] {
  return [
    { label: testCase.requirement.id, state: 'Requirement', mark: 'done', id: true },
    { label: testCase.scenario.id, state: 'Scenario', mark: 'done', id: true },
    { label: testCase.id, state: 'This test case', mark: own[testCase.status], id: true },
    lastRun(testCase),
    defects(testCase),
  ];
}

export function decidedBy({ status, history }: TestCase) {
  const event = history.findLast((entry) => entry.action === status);
  return event?.actor.type === 'person' ? { name: event.actor.name } : null;
}
