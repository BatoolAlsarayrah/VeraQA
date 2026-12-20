import { queryOptions } from '@tanstack/react-query';

import { keys, request } from '@/lib';
import { Report, type ReportPeriod } from '@/types';

export const reportQuery = (projectId: string, period: ReportPeriod) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'report', period],
    queryFn: () =>
      request(`/projects/${encodeURIComponent(projectId)}/reports`, Report, { query: { period } }),
  });
