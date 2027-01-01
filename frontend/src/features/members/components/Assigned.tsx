import { counted } from '@/lib';
import type { Member } from '@/types';

type Props = { workload: NonNullable<Member['workload']> };

export function Assigned({ workload }: Props) {
  const { assigned, done, unit } = workload;
  if (assigned === 0) return <span>Nothing assigned</span>;
  const text = `${String(done)} of ${counted(assigned, unit === 'defects' ? 'defect' : 'item')} ${unit === 'defects' ? 'fixed' : 'completed'}`;

  return (
    <span className="flex flex-col gap-1.5">
      <span className="tabular-nums">{text}</span>
      <span
        aria-hidden="true"
        className="block h-1 w-full max-w-35 overflow-hidden rounded-pill bg-neutral-bg"
      >
        <span
          className="block h-full rounded-pill bg-primary-fill"
          style={{ width: `${String(Math.round((Math.min(done, assigned) / assigned) * 100))}%` }}
        />
      </span>
    </span>
  );
}
