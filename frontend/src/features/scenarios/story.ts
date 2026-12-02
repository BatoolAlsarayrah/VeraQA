import { dayLabel } from '@/lib';
import type { Scenario, ScenarioTestCase } from '@/types';

export function decision({ status, history }: Scenario) {
  if (status === 'pending-review') {
    return 'Waiting for a QA lead or the project manager to approve it.';
  }
  const event = history.findLast((entry) => entry.action === status);
  const who = event?.actor.type === 'person' ? event.actor.name : 'Someone';
  const on = event ? ` on ${dayLabel(event.at.slice(0, 10))}` : '';
  return `${who} ${status} it${on}.`;
}

export function origin(scenario: Scenario) {
  const { requirement, history } = scenario;
  const author = history.find((entry) => entry.action === 'created')?.actor;
  const start =
    scenario.origin === 'ai' || author?.type !== 'person'
      ? `AI drafted it from ${requirement.id}.`
      : `${author.name} wrote it for ${requirement.id}.`;
  return `${start} ${decision(scenario)}`;
}

const results = { failed: 'Failed', blocked: 'Blocked', passed: 'Passed', 'not-run': 'Not run' };
const reviews = { 'pending-review': 'Pending review', approved: 'Approved', rejected: 'Rejected' };

export function ran({ lastResult, lastRun }: ScenarioTestCase) {
  if (!lastRun) return 'Not run yet';
  const at = lastRun.step ? ` at step ${String(lastRun.step)}` : '';
  return `${results[lastResult]}${at} in Run ${String(lastRun.number)}`;
}

export const caseLine = (entry: ScenarioTestCase) => `${reviews[entry.status]}. ${ran(entry)}.`;
