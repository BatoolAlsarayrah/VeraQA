import { describe, expect, it } from 'vitest';

import { forgetSession } from '@/lib';
import type { ResultInput } from '@/types';

import { clearDraft, readDraft, saveDraft } from './draft';

const input: ResultInput = {
  environment: 'Staging, Chrome 130',
  steps: [
    { n: 1, result: 'passed', actual: null },
    { n: 2, result: 'not-run', actual: null },
  ],
  blocked: null,
};

describe('result drafts', () => {
  it('keeps a draft per project, run and test case', () => {
    saveDraft('p', 12, 'TC-001', input);

    expect(readDraft('p', 12, 'TC-001', 2)).toEqual(input);
    expect(readDraft('p', 13, 'TC-001', 2)).toBeNull();
    clearDraft('p', 12, 'TC-001');
    expect(readDraft('p', 12, 'TC-001', 2)).toBeNull();
  });

  it('drops a draft whose steps no longer match the test case', () => {
    saveDraft('p', 12, 'TC-001', input);
    expect(readDraft('p', 12, 'TC-001', 3)).toBeNull();
  });

  describe('a draft saved before steps ran in order', () => {
    const old = (steps: ResultInput['steps'], blocked: ResultInput['blocked']) => {
      localStorage.setItem(
        'veraqa-results',
        JSON.stringify({ 'p/12/TC-001': { environment: input.environment, steps, blocked } }),
      );
      return readDraft('p', 12, 'TC-001', steps.length);
    };
    const why = {
      reason: 'environment-down' as const,
      details: 'Staging is down.',
      defectId: null,
    };

    it('clears the steps after a failed one, and the blocked reason with no blocked step left', () => {
      const draft = old(
        [
          { n: 1, result: 'passed', actual: null },
          { n: 2, result: 'failed', actual: 'The total was wrong.' },
          { n: 3, result: 'failed', actual: 'The receipt was missing.' },
          { n: 4, result: 'blocked', actual: null },
        ],
        why,
      );

      expect(draft?.steps).toEqual([
        { n: 1, result: 'passed', actual: null },
        { n: 2, result: 'failed', actual: 'The total was wrong.' },
        { n: 3, result: 'not-run', actual: null },
        { n: 4, result: 'not-run', actual: null },
      ]);
      expect(draft?.blocked).toBeNull();
    });

    it('clears the steps after a blocked one, and keeps its reason', () => {
      const draft = old(
        [
          { n: 1, result: 'blocked', actual: null },
          { n: 2, result: 'passed', actual: null },
          { n: 3, result: 'failed', actual: 'It crashed.' },
        ],
        why,
      );

      expect(draft?.steps.map((step) => step.result)).toEqual(['blocked', 'not-run', 'not-run']);
      expect(draft?.steps[2]?.actual).toBeNull();
      expect(draft?.blocked).toEqual(why);
    });

    it('clears steps marked after one left not run', () => {
      const draft = old(
        [
          { n: 1, result: 'passed', actual: null },
          { n: 2, result: 'not-run', actual: null },
          { n: 3, result: 'passed', actual: null },
        ],
        null,
      );

      expect(draft?.steps.map((step) => step.result)).toEqual(['passed', 'not-run', 'not-run']);
    });
  });

  it('forgets every draft when the session ends', () => {
    saveDraft('p', 12, 'TC-001', input);
    forgetSession();
    expect(readDraft('p', 12, 'TC-001', 2)).toBeNull();
    expect(localStorage.getItem('veraqa-results')).toBeNull();
  });
});
