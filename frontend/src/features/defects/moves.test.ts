import { describe, expect, it } from 'vitest';

import type { Capability, DefectStatus, DefectSummary } from '@/types';

import { allowed, ask, choice, done } from './moves';

const person = (id: string, name: string) => ({ id, name });

function defect(status: DefectStatus, assignee = 'qays-kaled'): DefectSummary {
  return {
    id: 'BUG-007',
    title: 'Account locks after 6 failed attempts instead of 5',
    description: 'The account locks on the sixth failed login attempt.',
    severity: 'high',
    priority: 'high',
    status,
    assignee: person(assignee, assignee === 'qays-kaled' ? 'Qays Kaled' : 'Maria Ayman'),
    reporter: person('batool-mahmoud', 'Batool Mahmoud'),
    testCase: null,
    reportedAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  };
}

const role =
  (...capabilities: Capability[]) =>
  (capability: Capability) =>
    capabilities.includes(capability);
const developer = role('fix');
const tester = role('test', 'workspace');
const manager = role('fix', 'test', 'manage', 'workspace');

const targets = (status: DefectStatus, can: typeof developer, me: string, assignee?: string) =>
  allowed(defect(status, assignee), can, me).map((move) => move.to);

describe('allowed moves', () => {
  it('lets the assigned developer fix or reject it', () => {
    expect(targets('open', developer, 'qays-kaled')).toEqual(['in-progress', 'invalid']);
    expect(targets('in-progress', developer, 'qays-kaled')).toEqual(['fixed', 'invalid']);
    expect(targets('reopened', developer, 'qays-kaled')).toEqual(['in-progress']);
    for (const status of ['fixed', 'retest', 'closed', 'invalid'] as const)
      expect(targets(status, developer, 'qays-kaled')).toEqual([]);
  });

  it('gives other developers nothing to move', () => {
    expect(targets('open', developer, 'lina-saeed')).toEqual([]);
  });

  it('lets QA retest, close and reopen', () => {
    expect(targets('fixed', tester, 'batool-hani')).toEqual(['retest']);
    expect(targets('retest', tester, 'batool-hani')).toEqual(['closed', 'reopened']);
    expect(targets('closed', tester, 'batool-hani')).toEqual(['reopened']);
    expect(targets('invalid', tester, 'batool-hani')).toEqual(['reopened']);
    for (const status of ['open', 'in-progress', 'reopened'] as const)
      expect(targets(status, tester, 'batool-hani')).toEqual([]);
  });

  it('gives a project manager fix moves only on defects assigned to them', () => {
    expect(targets('open', manager, 'maria-ayman')).toEqual([]);
    expect(targets('open', manager, 'maria-ayman', 'maria-ayman')).toEqual([
      'in-progress',
      'invalid',
    ]);
    expect(targets('fixed', manager, 'maria-ayman')).toEqual(['retest']);
  });
});

describe('move words', () => {
  it('asks for a note only where the lifecycle needs one', () => {
    const asks = allowed(defect('retest'), tester, 'batool-hani').map((move) =>
      ask(move, defect('retest')),
    );
    expect(asks[0]).toBeNull();
    expect(asks[1]).toMatchObject({ title: 'Retest failed', confirm: 'Reopen defect' });
    expect(ask({ action: 'mark-fixed', to: 'fixed' }, defect('in-progress'))?.lede).toBe(
      'Say what you changed. Batool Mahmoud and the team see this note on the defect.',
    );
  });

  it('names each move and its toast', () => {
    const [passed, failed] = allowed(defect('retest'), tester, 'batool-hani');
    expect(choice(passed!)).toBe('Closed, retest passed');
    expect(choice(failed!)).toBe('Reopened, retest failed');
    expect(done(passed!, 'BUG-007')).toBe('BUG-007 closed');
    expect(done({ action: 'start-fixing', to: 'in-progress' }, 'BUG-007')).toBe(
      'BUG-007 moved to In progress',
    );
    expect(done({ action: 'mark-fixed', to: 'fixed' }, 'BUG-007')).toBe('BUG-007 marked as fixed');
  });
});
