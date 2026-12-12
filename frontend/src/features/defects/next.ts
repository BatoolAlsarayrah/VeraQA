import { counted } from '@/lib';
import type { Defect, DefectEvent } from '@/types';

type Next = { heading: string; text: string };

const lastAction = (defect: Defect) => defect.history.at(-1)?.action;

// `fixer` is the assigned developer reading their own defect; everyone else reads the QA side.
export function nextStep(defect: Defect, fixer: boolean): Next {
  const developer = defect.assignee.name;
  const waiting = defect.waitingOn?.name ?? defect.reporter.name;
  const test = defect.source?.testCase.id ?? defect.testCase?.id ?? 'the test';

  switch (defect.status) {
    case 'open':
      return {
        heading: `Waiting for ${developer}`,
        text: fixer
          ? 'Start when you pick it up, or mark it invalid with a reason.'
          : `${developer} starts work on it. You’ll be notified when the status changes.`,
      };
    case 'in-progress':
      return {
        heading: 'Being fixed',
        text: fixer
          ? 'Mark it fixed once the change is on Staging, with a note on what you changed.'
          : `${developer} is working on it. You’ll be notified when it’s fixed.`,
      };
    case 'fixed':
      return {
        heading: 'Fixed',
        text: fixer
          ? `Waiting for ${waiting} to start the retest.`
          : `${developer} fixed it on Staging. Start the retest when you’re ready.`,
      };
    case 'retest':
      return {
        heading: `Retest ${String(defect.retests.length + 1)}`,
        text: fixer
          ? `Waiting for ${waiting} to retest. Developers can’t close their own defects.`
          : `Run ${test} again and record what happened.`,
      };
    case 'reopened':
      return {
        heading: lastAction(defect) === 'retest-failed' ? 'Retest failed' : 'Reopened',
        text: fixer
          ? 'The fix didn’t hold. Pick it up again.'
          : `The fix didn’t hold. ${developer} picks it up again.`,
      };
    case 'closed':
      return {
        heading: 'Closed',
        text: fixer
          ? `Closed. ${test} passes.`
          : `${test} passes. Reopen it if the problem comes back.`,
      };
    case 'invalid':
      return {
        heading: 'Marked invalid',
        text: fixer
          ? `${defect.reporter.name} reviews your reason and can reopen the defect.`
          : `${developer} says this isn’t a defect. Read the reason below, then reopen it if you disagree.`,
      };
  }
}

function happened(event: DefectEvent, retest: number, defect: Defect) {
  switch (event.action) {
    case 'reported':
      return defect.source
        ? `reported this defect from Run ${String(defect.source.run.number)} of ${defect.source.testCase.id}`
        : 'reported this defect';
    case 'assigned':
      return `assigned it to ${event.note ?? 'another developer'}`;
    case 'started-fixing':
      return 'started fixing it';
    case 'marked-fixed':
      return 'marked it fixed';
    case 'marked-invalid':
      return 'marked it invalid';
    case 'started-retest':
      return 'started the retest';
    case 'retest-passed':
      return `passed retest ${String(retest)} and closed it`;
    case 'retest-failed':
      return `failed retest ${String(retest)} and reopened it`;
    case 'reopened':
      return 'reopened it';
  }
}

// Fix notes and invalid reasons show under Developer notes, so history repeats only QA's notes.
export const showsNote = (event: DefectEvent) =>
  event.action === 'retest-failed' ||
  event.action === 'retest-passed' ||
  event.action === 'reopened';

export function retestSummary(defect: Defect) {
  const total = defect.retests.length;
  if (total === 0) return null;
  const failed = defect.retests.filter((retest) => retest.outcome === 'failed').length;
  return `${counted(total, 'retest')}, ${String(failed)} failed`;
}

export function reopenedCount(defect: Defect) {
  const times = defect.history.filter(
    (event) => event.action === 'retest-failed' || event.action === 'reopened',
  ).length;
  if (times === 0) return null;
  return times === 1 ? 'Reopened once' : `Reopened ${String(times)} times`;
}

export function historyLines(defect: Defect) {
  let retest = 0;
  return defect.history.map((event) => {
    if (event.action === 'retest-passed' || event.action === 'retest-failed') retest += 1;
    return { event, text: happened(event, retest, defect) };
  });
}
