import type { Capability, Role, Settings } from '@/types';

import { paths } from './paths';

// The live API sends each membership's capabilities. Only the fake session and the mock API build them from here.
const table: Record<Role, Capability[]> = {
  'project-manager': [
    'workspace',
    'upload',
    'approve',
    'edit',
    'test',
    'trace',
    'manage',
    'owner',
    'fix',
    'report',
    'approve-all',
    'ai',
    'draft-defect',
  ],
  'qa-lead': [
    'workspace',
    'upload',
    'approve',
    'edit',
    'test',
    'trace',
    'manage',
    'report',
    'approve-all',
    'ai',
    'draft-defect',
  ],
  'qa-engineer': ['workspace', 'approve', 'edit', 'test', 'trace', 'report', 'reanalyze', 'draft-defect'],
  developer: ['fix'],
};

export const roleLabels: Record<Role, string> = {
  'project-manager': 'Project manager',
  'qa-lead': 'QA lead',
  'qa-engineer': 'QA engineer',
  developer: 'Developer',
};

type Rules = Pick<Settings['rules'], 'bulkApproval' | 'engineersReportDefects'>;

// Project settings' review rules take away Approve all from everyone, and reporting defects from QA engineers.
export function capabilitiesFor(role: Role, rules?: Rules): Capability[] {
  return table[role].filter(
    (capability) =>
      !rules ||
      ((capability !== 'approve-all' || rules.bulkApproval) &&
        (capability !== 'report' || role !== 'qa-engineer' || rules.engineersReportDefects)),
  );
}

export function homePath(projectId: string, capabilities: Capability[]) {
  return capabilities.includes('workspace') ? paths.dashboard(projectId) : paths.defects(projectId);
}
