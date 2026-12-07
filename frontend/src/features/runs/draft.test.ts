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

  it('forgets every draft when the session ends', () => {
    saveDraft('p', 12, 'TC-001', input);
    forgetSession();
    expect(readDraft('p', 12, 'TC-001', 2)).toBeNull();
    expect(localStorage.getItem('veraqa-results')).toBeNull();
  });
});
