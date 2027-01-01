import { useQuery } from '@tanstack/react-query';

import { membersQuery } from '@/features/members';

import { defectsQuery } from './api';
import type { Developer } from './components/ChangeDeveloper';
import { isActive } from './words';

export function useDevelopers(projectId: string, enabled: boolean): Developer[] {
  const members = useQuery({ ...membersQuery(projectId), enabled });
  const defects = useQuery({ ...defectsQuery(projectId), enabled });
  const open = (id: string) =>
    (defects.data?.items ?? []).filter((defect) => defect.assignee.id === id && isActive(defect))
      .length;

  return (members.data ?? [])
    .filter(
      (member) =>
        member.status !== 'invited' &&
        member.role === 'developer' &&
        member.capabilities.includes('fix'),
    )
    .sort(
      (a, b) =>
        Number(a.capabilities.includes('manage')) - Number(b.capabilities.includes('manage')),
    )
    .map((member) => ({ person: { id: member.id, name: member.name }, open: open(member.id) }));
}
