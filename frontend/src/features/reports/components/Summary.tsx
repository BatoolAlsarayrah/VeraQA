import { StatTiles } from '@/components/domain';
import type { Report } from '@/types';

import { summaryStats } from '../stats';

export function Summary({ report }: { report: Report }) {
  return <StatTiles joined label="Summary" stats={summaryStats(report)} />;
}
