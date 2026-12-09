import type { Capability, DefectStatus, DefectSummary } from '@/types';

import { label } from './words';

export type Action =
  | 'start-fixing'
  | 'mark-fixed'
  | 'mark-invalid'
  | 'start-retest'
  | 'retest-passed'
  | 'retest-failed'
  | 'reopen';

export type Ask = {
  title: string;
  lede: string;
  label: string;
  empty: string;
  confirm: string;
  danger?: boolean;
};

export type Move = { action: Action; to: DefectStatus };

const developer: Partial<Record<DefectStatus, Move[]>> = {
  open: [
    { action: 'start-fixing', to: 'in-progress' },
    { action: 'mark-invalid', to: 'invalid' },
  ],
  reopened: [{ action: 'start-fixing', to: 'in-progress' }],
  'in-progress': [
    { action: 'mark-fixed', to: 'fixed' },
    { action: 'mark-invalid', to: 'invalid' },
  ],
};

const tester: Partial<Record<DefectStatus, Move[]>> = {
  fixed: [{ action: 'start-retest', to: 'retest' }],
  retest: [
    { action: 'retest-passed', to: 'closed' },
    { action: 'retest-failed', to: 'reopened' },
  ],
  closed: [{ action: 'reopen', to: 'reopened' }],
  invalid: [{ action: 'reopen', to: 'reopened' }],
};

// Fix moves belong to the assignee only, even for a project manager who can also fix.
export function allowed(
  defect: DefectSummary,
  can: (capability: Capability) => boolean,
  meId: string,
): Move[] {
  const fixes = can('fix') && defect.assignee.id === meId ? (developer[defect.status] ?? []) : [];
  const tests = can('test') ? (tester[defect.status] ?? []) : [];
  return [...fixes, ...tests];
}

export function moveTo(
  defect: DefectSummary,
  to: DefectStatus,
  can: (capability: Capability) => boolean,
  meId: string,
) {
  return allowed(defect, can, meId).find((move) => move.to === to) ?? null;
}

export function ask({ action }: Move, defect: DefectSummary): Ask | null {
  const { assignee, reporter } = defect;
  switch (action) {
    case 'mark-fixed':
      return {
        title: 'Mark as fixed',
        lede: `Say what you changed. ${reporter.name} and the team see this note on the defect.`,
        label: 'Fix note',
        empty: 'Write a fix note before you mark it fixed.',
        confirm: 'Mark as fixed',
      };
    case 'mark-invalid':
      return {
        title: 'Mark as invalid',
        lede: `Say why this isn’t a defect. ${reporter.name} reviews the reason and can reopen it.`,
        label: 'Reason',
        empty: 'Write a reason before you mark it invalid.',
        confirm: 'Mark as invalid',
      };
    case 'retest-failed':
      return {
        title: 'Retest failed',
        lede: `Say what happened this time. ${assignee.name} sees this note.`,
        label: 'What happened',
        empty: 'Say what happened before you record the failed retest.',
        confirm: 'Reopen defect',
        danger: true,
      };
    case 'reopen':
      return {
        title: `Reopen ${defect.id}`,
        lede: `Say why it’s coming back. ${assignee.name} sees this note.`,
        label: 'Why reopen it',
        empty: 'Say why before you reopen it.',
        confirm: 'Reopen defect',
      };
    default:
      return null;
  }
}

export function done({ action, to }: Move, id: string) {
  switch (action) {
    case 'mark-fixed':
      return `${id} marked as fixed`;
    case 'mark-invalid':
      return `${id} marked as invalid`;
    case 'retest-passed':
      return `${id} closed`;
    case 'retest-failed':
    case 'reopen':
      return `${id} reopened`;
    default:
      return `${id} moved to ${label(to)}`;
  }
}

export function choice({ action, to }: Move) {
  if (action === 'retest-passed') return 'Closed, retest passed';
  if (action === 'retest-failed') return 'Reopened, retest failed';
  return label(to);
}

type Look = 'primary' | 'secondary' | 'danger';

const buttons: Record<Action, { text: string; look: Look; rank: number }> = {
  'start-fixing': { text: 'Start fixing', look: 'primary', rank: 0 },
  'mark-fixed': { text: 'Mark as fixed', look: 'primary', rank: 0 },
  'mark-invalid': { text: 'Mark as invalid', look: 'secondary', rank: 1 },
  'start-retest': { text: 'Start retest', look: 'primary', rank: 0 },
  'retest-failed': { text: 'Retest failed', look: 'danger', rank: 0 },
  'retest-passed': { text: 'Retest passed', look: 'primary', rank: 1 },
  reopen: { text: 'Reopen', look: 'secondary', rank: 0 },
};

export function actions(moves: Move[], status: DefectStatus) {
  return moves
    .map((move) => {
      const { text, look, rank } = buttons[move.action];
      const again = move.action === 'start-fixing' && status === 'reopened';
      return { move, text: again ? 'Start fixing again' : text, look, rank };
    })
    .sort((a, b) => a.rank - b.rank);
}
