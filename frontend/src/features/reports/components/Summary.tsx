import { StatTiles } from '@/components/domain';
import { counted } from '@/lib';
import type { Report } from '@/types';

import { percent } from '../share';

function coverage(label: string, { covered, total }: Report['scenarioCoverage']) {
  return {
    label,
    value: percent(covered, total),
    unit: '%' as const,
    note: total
      ? `${String(covered)} of ${counted(total, 'approved requirement')}`
      : 'No approved requirements yet',
  };
}

function defectsNote({ critical, high, medium, low }: Report['openDefects']) {
  if (critical + high + medium + low === 0) return 'None open';
  if (critical + high === 0) return 'None critical or high';
  return [critical && `${String(critical)} critical`, high && `${String(high)} high`]
    .filter(Boolean)
    .join(', ');
}

function passNote({ run, ran, total }: Report['passRate']) {
  if (run === null) return 'No run yet';
  if (ran === 0) return `Run ${String(run)}, nothing run yet`;
  return `Run ${String(run)}, ${counted(total, 'approved test case')}`;
}

export function Summary({ report }: { report: Report }) {
  const { requirements, passRate, openDefects } = report;

  return (
    <StatTiles
      joined
      label="Summary"
      stats={[
        {
          label: 'Requirements',
          value: requirements.total,
          note: `${String(requirements.approved)} approved, ${String(requirements.pending)} pending review`,
        },
        coverage('Scenario coverage', report.scenarioCoverage),
        coverage('Test case coverage', report.testCaseCoverage),
        {
          label: 'Pass rate',
          value: passRate.run === null ? null : percent(passRate.passed, passRate.ran),
          unit: '%',
          note: passNote(passRate),
        },
        {
          label: 'Open defects',
          value: openDefects.critical + openDefects.high + openDefects.medium + openDefects.low,
          note: defectsNote(openDefects),
        },
      ]}
    />
  );
}
