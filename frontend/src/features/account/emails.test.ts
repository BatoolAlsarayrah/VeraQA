import { describe, expect, it } from 'vitest';

import { capabilitiesFor } from '@/lib';
import type { Membership, Role } from '@/types';

import { optionsFor } from './emails';

const as = (...roles: Role[]): Membership[] =>
  roles.map((role, index) => ({
    projectId: `p-${String(index)}`,
    projectName: `Project ${String(index)}`,
    role,
    capabilities: capabilitiesFor(role),
  }));

const keys = (roles: Role[]) => optionsFor(as(...roles)).map((option) => option.key);

describe('optionsFor', () => {
  it('gives each kind of work its own emails', () => {
    expect(keys(['qa-lead'])).toEqual([
      'analysis-ready',
      'test-failed',
      'defect-reopened',
      'member-joined',
      'tests-assigned',
      'retest-ready',
      'review-decision',
      'run-started',
    ]);
    expect(keys(['qa-engineer'])).toEqual([
      'analysis-ready',
      'test-failed',
      'defect-reopened',
      'member-joined',
      'tests-assigned',
      'retest-ready',
      'review-decision',
      'run-started',
    ]);
    expect(keys(['developer'])).toEqual(['defect-assigned', 'fix-failed-retest', 'fix-closed']);
  });

  it('combines them for someone with different roles in different projects', () => {
    expect(keys(['developer', 'qa-lead'])).toHaveLength(11);
    expect(keys(['project-manager'])).toHaveLength(11);
  });
});
