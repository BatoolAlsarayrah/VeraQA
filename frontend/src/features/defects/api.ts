import { queryOptions } from '@tanstack/react-query';

import { keys, request } from '@/lib';
import { DefectSummary, list } from '@/types';

export const defectsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'defects'],
    queryFn: () =>
      request(`/projects/${encodeURIComponent(projectId)}/defects`, list(DefectSummary)),
  });
