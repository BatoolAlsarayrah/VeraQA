import type { ReportPeriod } from '@/types';

export const periods: { value: ReportPeriod; label: string }[] = [
  { value: 'active', label: 'Active runs' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'all', label: 'All time' },
];
