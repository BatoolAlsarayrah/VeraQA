import { roleLabels } from '@/lib';
import type { InviteRole } from '@/types';

export const roles: InviteRole[] = ['qa-engineer', 'qa-lead', 'developer'];

export const roleHints: Record<InviteRole, string> = {
  'qa-lead': 'QA leads coordinate the work, use AI analysis and generation, and approve drafts.',
  'qa-engineer': 'QA engineers review and approve requirements, scenarios and test cases, run tests, report defects and use AI to draft defect reports. AI analysis and scenario or test-case generation are limited to QA leads and project managers.',
  developer: 'Developers fix the defects assigned to them, and see only those defects.',
};

export function roleNoun(role: InviteRole) {
  return role === 'developer' ? 'developer' : roleLabels[role];
}
