import { describe, expect, it } from 'vitest';

import type { RunEntry, TestResult } from '@/types';

import { nextTest } from './next';

const entry = (id: string, who: string | null, result: TestResult, ready = false): RunEntry => ({
  testCase: { id, title: id },
  scenario: { id: 'SC-001', title: 'Sign in' },
  assignee: who ? { id: who, name: who } : null,
  result,
  blocked: null,
  readyToRunAgain: ready,
});

describe('nextTest', () => {
  it('picks your next not-run test, then one that’s ready to run again', () => {
    const entries = [
      entry('TC-001', 'me', 'blocked', true),
      entry('TC-002', 'someone', 'not-run'),
      entry('TC-003', 'me', 'not-run'),
      entry('TC-004', null, 'not-run'),
    ];

    expect(nextTest(entries, 'me', 'TC-009')).toBe('TC-003');
    expect(nextTest(entries, 'me', 'TC-003')).toBe('TC-001');
    expect(nextTest(entries.slice(1), 'me', 'TC-003')).toBeNull();
  });
});
