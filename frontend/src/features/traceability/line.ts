import { type Status, statuses } from '@/components/domain';
import { counted, paths } from '@/lib';
import type { DefectRef, TraceRequirement, TraceTestCase } from '@/types';

export type Kind = 'requirement' | 'scenario' | 'test-case' | 'run' | 'defect';

// `line` is healthy, `bad` is on a failing path, `muted` hasn't been reached (not run).
export type Tone = 'line' | 'bad' | 'muted';

export type Word = 'ok' | 'bad' | 'warn' | 'plain' | 'muted';

export type Stop = {
  key: string;
  kind: Kind;
  id: string;
  title: string;
  to: string;
  status: { text: string; word: Word } | null;
  note: string | null;
  more: string | null;
  tone: Tone;
  children: Stop[];
};

export const COLUMNS: { kind: Kind; heading: string; one: string }[] = [
  { kind: 'requirement', heading: 'Requirement', one: 'Requirement' },
  { kind: 'scenario', heading: 'Scenarios', one: 'Scenario' },
  { kind: 'test-case', heading: 'Test cases', one: 'Test case' },
  { kind: 'run', heading: 'Test runs', one: 'Test run' },
  { kind: 'defect', heading: 'Defects', one: 'Defect' },
];

const words: Record<string, Word> = {
  ok: 'ok',
  bad: 'bad',
  'bad-fill': 'bad',
  warn: 'warn',
  progress: 'plain',
  neutral: 'muted',
};

function said(status: Status) {
  const { label, tone } = statuses[status];
  return { text: label, word: words[tone] ?? 'plain' };
}

const failing = (status: Status) =>
  status === 'failed' || status === 'open' || status === 'reopened';

function defect(projectId: string, owner: string, bug: DefectRef): Stop {
  return {
    key: `${owner}-${bug.id}`,
    kind: 'defect',
    id: bug.id,
    title: bug.title,
    to: paths.defect(projectId, bug.id),
    status: said(bug.status),
    note: null,
    more: null,
    tone: failing(bug.status) ? 'bad' : 'line',
    children: [],
  };
}

function testCase(projectId: string, test: TraceTestCase): Stop {
  const bugs = test.defects.map((bug) => defect(projectId, test.id, bug));
  const { lastRun: run, lastResult: result } = test;
  const ran = run && result !== 'not-run';
  const at = run?.step ? ` at step ${String(run.step)}` : '';
  const children: Stop[] = ran
    ? [
        {
          key: `${test.id}-run`,
          kind: 'run',
          id: `Run ${String(run.number)}`,
          title: result === 'passed' ? 'All steps passed' : `${statuses[result].label}${at}`,
          to: paths.runTest(projectId, String(run.number), test.id),
          status: said(result),
          note: null,
          more: run.name,
          tone: failing(result) ? 'bad' : 'line',
          children: bugs,
        },
      ]
    : bugs;
  return {
    key: test.id,
    kind: 'test-case',
    id: test.id,
    title: test.title,
    to: paths.testCase(projectId, test.id),
    status: ran ? null : said('not-run'),
    note: bugs.length ? counted(bugs.length, 'defect') : null,
    more: null,
    tone: ran ? 'line' : 'muted',
    children,
  };
}

// Only approved work is on the line; drafts can't be traced until someone approves them.
export function line(projectId: string, requirement: TraceRequirement): Stop {
  const scenarios = requirement.scenarios.filter((scenario) => scenario.status === 'approved');
  return {
    key: requirement.id,
    kind: 'requirement',
    id: requirement.id,
    title: requirement.title,
    to: paths.requirement(projectId, requirement.id),
    status: said('approved'),
    note: null,
    more: null,
    tone: 'line',
    children: scenarios.map((scenario) => {
      const tests = scenario.testCases.filter((test) => test.status === 'approved');
      return {
        key: scenario.id,
        kind: 'scenario',
        id: scenario.id,
        title: scenario.title,
        to: paths.scenario(projectId, scenario.id),
        status: tests.length ? null : { text: 'No test cases', word: 'warn' },
        note: tests.length ? counted(tests.length, 'test case') : null,
        more: null,
        tone: 'line',
        children: tests.map((test) => testCase(projectId, test)),
      };
    }),
  };
}

export type Placed = { stop: Stop; row: number; column: number; parent: Stop | null };

// Every stop without children takes a row of its own; a stop with children sits on the row of
// its first child, so each branch reads straight across.
export function place(root: Stop) {
  const placed: Placed[] = [];
  let rows = 0;
  function visit(stop: Stop, parent: Stop | null) {
    const column = COLUMNS.findIndex((each) => each.kind === stop.kind);
    const at = { stop, row: rows, column, parent };
    placed.push(at);
    if (stop.children.length === 0) rows += 1;
    stop.children.forEach((child) => visit(child, stop));
  }
  visit(root, null);
  return { placed, rows };
}

export function tally(root: Stop) {
  const ids = { scenario: new Set<string>(), 'test-case': new Set<string>(), defect: new Set() };
  (function walk(stop: Stop) {
    if (stop.kind in ids) ids[stop.kind as keyof typeof ids].add(stop.id);
    stop.children.forEach(walk);
  })(root);
  return [
    counted(ids.scenario.size, 'scenario'),
    counted(ids['test-case'].size, 'test case'),
    counted(ids.defect.size, 'defect'),
  ].join(', ');
}
