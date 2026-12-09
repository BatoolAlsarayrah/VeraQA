import { statuses } from '@/components/domain';
import type { DefectStatus, DefectSummary, Severity } from '@/types';

export const COLUMNS = ['open', 'in-progress', 'fixed', 'retest', 'reopened'] as const;
export const FOLDED = ['closed', 'invalid'] as const;
export const STATUSES: DefectStatus[] = [...COLUMNS, ...FOLDED];
export const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low'];

export const tabId = (status: DefectStatus) => `defects-tab-${status}`;
export const panelId = 'defects-panel';

export const label = (status: DefectStatus) => statuses[status].label;

export const lines: Record<DefectStatus, string> = {
  open: 'bg-bad',
  'in-progress': 'bg-primary-fill',
  fixed: 'bg-ok-fill',
  retest: 'bg-warn-fill',
  reopened: 'bg-bad',
  closed: 'bg-text-3',
  invalid: 'bg-text-3',
};

export const isActive = (defect: DefectSummary) =>
  defect.status !== 'closed' && defect.status !== 'invalid';

export const isStatus = (value: string | null): value is DefectStatus =>
  STATUSES.some((status) => status === value);

export function inStatus(defects: DefectSummary[], status: DefectStatus) {
  return defects
    .filter((defect) => defect.status === status)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id));
}

export function lede(defects: DefectSummary[], mine: boolean) {
  const active = defects.filter(isActive).length;
  if (mine) return `${String(active)} assigned to you. Move each one along as you work on it.`;
  return `${String(active)} open. Each one is linked to the test that found it.`;
}
