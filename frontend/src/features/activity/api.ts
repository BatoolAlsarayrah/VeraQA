import { infiniteQueryOptions } from '@tanstack/react-query';

import { keys, request } from '@/lib';
import { ActivityPage } from '@/types';

export type Filters = { person: string; type: string };

const LIMIT = 50;

export const activityQuery = (projectId: string, filters: Filters) =>
  infiniteQueryOptions({
    queryKey: [...keys.project(projectId), 'activity', filters],
    initialPageParam: '',
    queryFn: ({ pageParam }) =>
      request(`/projects/${encodeURIComponent(projectId)}/activity`, ActivityPage, {
        query: {
          limit: String(LIMIT),
          ...(filters.person && { person: filters.person }),
          ...(filters.type && { type: filters.type }),
          ...(pageParam && { cursor: pageParam }),
        },
      }),
    getNextPageParam: (page) => page.nextCursor,
  });
