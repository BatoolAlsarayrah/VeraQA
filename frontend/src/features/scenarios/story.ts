import { dayLabel } from '@/lib';
import type { Scenario, ScenarioTestCase } from '@/types';

export function decision({ status, history }: Scenario) {
  if (status === 'pending-review') {
    return 'Waiting for a project member with approval access to approve it.';
  }
  const event = history.findLast((entry) => entry.action === status);
  const who = event?.actor.type === 'person' ? event.actor.name : 'Someone';
  const on = event ? ` on ${dayLabel(event.at.slice(0, 10))}` : '';
  return `${who} ${status} it${on}.`;
}

export function origin(scenario: Scenario) {
  return `AI drafted it from ${scenario.requirement.id}. ${decision(scenario)}`;
}

const results = { failed: 'Failed', blocked: 'Blocked', passed: 'Passed', 'not-run': 'Not run' };
const reviews = { 'pending-review': 'Pending review', approved: 'Approved', rejected: 'Rejected' };

export function ran({ lastResult, lastRun }: ScenarioTestCase) {
  if (!lastRun) return 'Not run yet';
  const at = lastRun.step ? ` at step ${String(lastRun.step)}` : '';
  return `${results[lastResult]}${at} in Run ${String(lastRun.number)}`;
}

export const caseLine = (entry: ScenarioTestCase) => `${reviews[entry.status]}. ${ran(entry)}.`;
