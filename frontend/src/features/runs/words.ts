import { statuses } from '@/components/domain';
import type {
  BlockedReason,
  DefectRef,
  outcome,
  ResultCounts,
  RunSummary,
  TestResult,
} from '@/types';
import { nextStep } from '@/types';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });

export const runName = ({ number, name }: Pick<RunSummary, 'number' | 'name'>) =>
  `Run ${String(number)} · ${name}`;

export function onDay(iso: string, now = Date.now()) {
  const at = new Date(iso);
  const today = new Date(now);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (at.toDateString() === today.toDateString()) return 'today';
  if (at.toDateString() === yesterday.toDateString()) return 'yesterday';
  return day.format(at);
}

export const total = ({ passed, failed, blocked, notRun }: ResultCounts) =>
  passed + failed + blocked + notRun;

export const reasons: Record<BlockedReason, string> = {
  'environment-down': 'Environment down',
  'test-data-missing': 'Test data missing',
  'blocked-by-defect': 'Blocked by a defect',
  'depends-on-test': 'Depends on another test',
  other: 'Other',
};

export const defectLabel = ({ id, status }: DefectRef) => `${id}, ${statuses[status].label}`;

type Sentence = {
  result: ReturnType<typeof outcome>;
  steps: { n: number; result: TestResult }[];
  blocked: { reason: BlockedReason | ''; defect: DefectRef | null } | null;
  defect: DefectRef | null;
};

export function sentence({ result, steps, blocked, defect }: Sentence) {
  const at = (mark: TestResult) => steps.find((step) => step.result === mark)?.n ?? 1;
  if (result === 'passed') return 'Every step passed.';
  if (result === 'failed') {
    const step = `Step ${String(at('failed'))} failed.`;
    return defect
      ? `${step} It’s reported as ${defect.id} (${statuses[defect.status].label}).`
      : `${step} Report it from that step so the developer can pick it up.`;
  }
  if (result === 'blocked') {
    const where = `Blocked at step ${String(at('blocked'))}`;
    if (blocked?.defect) {
      return `${where} by ${blocked.defect.id} (${statuses[blocked.defect.status].label}). You can run it again once that’s fixed.`;
    }
    return blocked?.reason
      ? `${where}: ${reasons[blocked.reason].toLowerCase()}.`
      : `${where}. Say why it’s blocked.`;
  }
  return `Step ${String(nextStep(steps) ?? 1)} is next.`;
}

export const tally = ({ passed, failed, blocked, notRun }: ResultCounts) =>
  `${String(passed)} passed, ${String(failed)} failed, ${String(blocked)} blocked and ${String(notRun)} not run.`;

export function firstSentence(text: string, max = 100) {
  const sentence = (/^.*?[.!?](?=\s|$)/.exec(text.trim())?.[0] ?? text.trim()).replace(
    /[.!?]$/,
    '',
  );
  return sentence.length > max ? `${sentence.slice(0, max - 1).trimEnd()}…` : sentence;
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
