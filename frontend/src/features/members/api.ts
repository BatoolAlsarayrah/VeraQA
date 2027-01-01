import { queryOptions } from '@tanstack/react-query';

import { keys, none, queryClient, request } from '@/lib';
import { InviteCandidate, type InviteInput, type InviteRole, list, Member } from '@/types';

export const membersQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'members'],
    queryFn: async () =>
      (await request(`/projects/${encodeURIComponent(projectId)}/members`, list(Member))).items,
  });

export const inviteCandidatesQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'invite-candidates'],
    queryFn: async () =>
      (await request(`/projects/${encodeURIComponent(projectId)}/invite-candidates`, list(InviteCandidate)))
        .items,
    refetchInterval: 30_000,
  });

export async function invite(projectId: string, input: InviteInput) {
  await request(`/projects/${encodeURIComponent(projectId)}/invitations`, none, {
    method: 'POST',
    body: input,
  });
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
}

export async function changeRole(projectId: string, memberId: string, role: InviteRole) {
  await request(
    `/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(memberId)}`,
    none,
    { method: 'PATCH', body: { role } },
  );
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
}
