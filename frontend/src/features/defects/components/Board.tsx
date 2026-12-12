import { LayoutGroup } from 'motion/react';
import { lazy, Suspense, useState } from 'react';

import type { DefectStatus, DefectSummary } from '@/types';

import { COLUMNS, FOLDED, inStatus } from '../words';
import { Column } from './Column';
import { FoldedRow } from './FoldedRow';

const DragLayer = lazy(() =>
  import('./DragLayer').then((module) => ({ default: module.DragLayer })),
);

type Props = {
  projectId: string;
  defects: DefectSummary[];
};

export function Board({ projectId, defects }: Props) {
  const [shown, setShown] = useState<DefectStatus[]>([]);
  const toggle = (status: DefectStatus) =>
    setShown((now) => (now.includes(status) ? now.filter((s) => s !== status) : [...now, status]));

  const board = (
    <LayoutGroup>
      <div className="grid grid-cols-5 items-start gap-4">
        {COLUMNS.map((status) => (
          <Column
            key={status}
            projectId={projectId}
            status={status}
            defects={inStatus(defects, status)}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {FOLDED.map((status) => (
          <FoldedRow
            key={status}
            projectId={projectId}
            status={status}
            defects={inStatus(defects, status)}
            open={shown.includes(status)}
            onToggle={() => toggle(status)}
          />
        ))}
      </div>
    </LayoutGroup>
  );

  return (
    <Suspense fallback={board}>
      <DragLayer>{board}</DragLayer>
    </Suspense>
  );
}
