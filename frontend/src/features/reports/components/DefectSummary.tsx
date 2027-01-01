import { Link } from 'react-router';

import { PriorityBadge } from '@/components/domain';
import { Panel } from '@/components/ui';
import { paths } from '@/lib';
import type { Report } from '@/types';

const statusRows = [
  ['Open or reopened', 'open'],
  ['In progress', 'inProgress'],
  ['Fixed / ready for retest', 'readyForRetest'],
  ['Closed', 'closed'],
  ['Invalid', 'invalid'],
] as const;

const statusLabel: Record<Report['topOpenDefects'][number]['status'], string> = {
  open: 'Open',
  'in-progress': 'In progress',
  fixed: 'Fixed',
  retest: 'Ready for retest',
  closed: 'Closed',
  reopened: 'Reopened',
  invalid: 'Invalid',
};

export function DefectSummary({ report, projectId }: { report: Report; projectId: string }) {
  const { openDefects, defectStatuses, topOpenDefects } = report;
  const openTotal = openDefects.critical + openDefects.high + openDefects.medium + openDefects.low;

  return (
    <Panel title="Defect summary" description={`${String(openTotal)} unclosed defects in this project.`}>
      <div className="grid gap-5 tablet:grid-cols-2">
        <section aria-label="Unclosed defects by severity" className="flex flex-col gap-3">
          <h3 className="text-label text-text">By severity</h3>
          {(['critical', 'high', 'medium', 'low'] as const).map((severity) => (
            <div key={severity} className="flex items-center justify-between gap-3">
              <PriorityBadge level={severity} />
              <span className="text-label tabular-nums text-text">{openDefects[severity]}</span>
            </div>
          ))}
        </section>
        <section aria-label="Defects by status" className="flex flex-col gap-3">
          <h3 className="text-label text-text">By status</h3>
          {statusRows.map(([label, key]) => (
            <div key={key} className="flex items-center justify-between gap-3 text-body-sm">
              <span className="text-text-2">{label}</span>
              <span className="font-semibold tabular-nums text-text">{defectStatuses[key]}</span>
            </div>
          ))}
        </section>
      </div>
      <section aria-label="Top open defects" className="border-t border-border pt-4">
        <h3 className="mb-3 text-label text-text">Top unclosed defects</h3>
        {topOpenDefects.length ? (
          <ul className="flex flex-col gap-3">
            {topOpenDefects.map((defect) => (
              <li key={defect.id} className="flex flex-wrap items-start gap-x-2 gap-y-1 text-body-sm">
                <Link to={paths.defect(projectId, defect.id)} className="font-semibold text-primary hover:underline">
                  {defect.id}
                </Link>
                <PriorityBadge level={defect.severity} />
                <span className="min-w-0 flex-1 text-text">{defect.title}</span>
                <span className="text-text-3">{statusLabel[defect.status]}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body-sm text-text-2">No unclosed defects.</p>
        )}
      </section>
    </Panel>
  );
}
