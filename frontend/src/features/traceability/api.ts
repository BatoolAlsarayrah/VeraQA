import { queryOptions } from '@tanstack/react-query';

import { keys, request } from '@/lib';
import { Trace } from '@/types';

export const traceQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'traceability'],
    queryFn: () => request(`/projects/${encodeURIComponent(projectId)}/traceability`, Trace),
  });
