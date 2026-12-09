import { cn } from '@/lib';
import type { DefectSummary } from '@/types';

import { DefectCard } from './DefectCard';

type Props = {
  projectId: string;
  defects: DefectSummary[];
  label: string;
  className?: string;
};

export function Cards({ projectId, defects, label, className }: Props) {
  if (defects.length === 0) {
    return (
      <p className="grid min-h-16 place-items-center rounded-control bg-subtle p-3 text-label text-text-2">
        Nothing here
      </p>
    );
  }

  return (
    <ul
      aria-label={label}
      className={cn('flex flex-col gap-1.5 rounded-control bg-subtle p-1.5', className)}
    >
      {defects.map((defect) => (
        <DefectCard key={defect.id} projectId={projectId} defect={defect} />
      ))}
    </ul>
  );
}
