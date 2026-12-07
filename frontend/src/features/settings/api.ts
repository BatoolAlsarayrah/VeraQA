import { queryOptions } from '@tanstack/react-query';

import { keys, request } from '@/lib';
import { Settings } from '@/types';

export const settingsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'settings'],
    queryFn: () => request(`/projects/${encodeURIComponent(projectId)}/settings`, Settings),
  });
