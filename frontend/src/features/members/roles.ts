import { roleLabels } from '@/lib';
import type { InviteRole } from '@/types';

export const roles: InviteRole[] = ['qa-engineer', 'qa-lead', 'developer'];

export const roleHints: Record<InviteRole, string> = {
  'qa-lead': 'QA leads coordinate the work and approve requirements and AI drafts.',
  'qa-engineer': 'QA engineers review, run tests and report defects. They can’t approve AI drafts.',
  developer: 'Developers fix the defects assigned to them, and see only those defects.',
};

export function roleNoun(role: InviteRole) {
  return role === 'developer' ? 'developer' : roleLabels[role];
}
