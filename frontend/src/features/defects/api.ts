import { queryOptions } from '@tanstack/react-query';

import { keys, queryClient, request } from '@/lib';
import { Defect, type DefectInput, DefectSummary, list } from '@/types';

export const defectsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'defects'],
    queryFn: () =>
      request(`/projects/${encodeURIComponent(projectId)}/defects`, list(DefectSummary)),
  });

export async function reportDefect(projectId: string, input: DefectInput) {
  const defect = await request(`/projects/${encodeURIComponent(projectId)}/defects`, Defect, {
    method: 'POST',
    body: input,
  });
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return defect;
}
