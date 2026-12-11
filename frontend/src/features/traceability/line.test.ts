import { describe, expect, it } from 'vitest';

import type { TraceRequirement, TraceTestCase } from '@/types';

import { line, place, tally } from './line';

const test = (id: string, extra: Partial<TraceTestCase> = {}): TraceTestCase => ({
  id,
  title: `${id} title`,
  status: 'approved',
  lastResult: 'not-run',
  lastRun: null,
  defects: [],
  ...extra,
});

const requirement: TraceRequirement = {
  id: 'REQ-014',
  title: 'Lock the account',
  text: 'The system shall lock the account.',
  scenarios: [
    {
      id: 'SC-007',
      title: 'Lock on the 5th failed login',
      status: 'approved',
      testCases: [
        test('TC-031', {
          lastResult: 'failed',
          lastRun: { number: 12, name: 'Sprint 4 regression', step: 3 },
          defects: [{ id: 'BUG-007', title: 'Locks after 6', status: 'open' }],
        }),
        test('TC-032'),
        test('TC-099', { status: 'pending-review' }),
      ],
    },
    { id: 'SC-008', title: 'Unlock after 15 minutes', status: 'approved', testCases: [] },
    { id: 'SC-009', title: 'Draft', status: 'pending-review', testCases: [] },
  ],
};

describe('line', () => {
  const root = line('shop', requirement);

  it('keeps only approved work and runs each test case through its last run', () => {
    expect(root.children.map((stop) => stop.id)).toEqual(['SC-007', 'SC-008']);
    const [failing, idle] = root.children[0]?.children ?? [];
    expect(root.children[0]?.children.map((stop) => stop.id)).toEqual(['TC-031', 'TC-032']);

    const run = failing?.children[0];
    expect(run).toMatchObject({
      id: 'Run 12',
      title: 'Failed at step 3',
      status: { text: 'Failed', word: 'bad' },
      tone: 'bad',
      to: '/projects/shop/runs/12/TC-031',
      more: 'Sprint 4 regression',
    });
    expect(run?.children[0]).toMatchObject({
      id: 'BUG-007',
      tone: 'bad',
      status: { text: 'Open' },
    });
    expect(failing?.note).toBe('1 defect');
    expect(idle).toMatchObject({ tone: 'muted', status: { text: 'Not run' }, children: [] });
  });

  it('says when a scenario has no test cases', () => {
    expect(root.children[1]).toMatchObject({
      status: { text: 'No test cases', word: 'warn' },
      note: null,
    });
    expect(root.children[0]?.note).toBe('2 test cases');
  });

  it('gives every branch its own row, with each stop on its first child’s row', () => {
    const { placed, rows } = place(root);
    const at = Object.fromEntries(placed.map((each) => [each.stop.id, [each.row, each.column]]));

    expect(rows).toBe(3);
    expect(at).toEqual({
      'REQ-014': [0, 0],
      'SC-007': [0, 1],
      'TC-031': [0, 2],
      'Run 12': [0, 3],
      'BUG-007': [0, 4],
      'TC-032': [1, 2],
      'SC-008': [2, 1],
    });
  });

  it('counts what’s on the line', () => {
    expect(tally(root)).toBe('2 scenarios, 2 test cases, 1 defect');
  });
});
