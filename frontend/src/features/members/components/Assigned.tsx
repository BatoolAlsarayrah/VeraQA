import { counted } from '@/lib';
import type { Member } from '@/types';

type Props = { workload: NonNullable<Member['workload']> };

export function Assigned({ workload }: Props) {
  const { assigned, done, unit } = workload;
  if (assigned === 0) return <span className="text-text-2">Nothing assigned</span>;
  const text =
    unit === 'defects'
      ? `${counted(assigned, 'defect')}, ${String(done)} fixed`
      : `${counted(assigned, 'item')}, ${String(done)} done`;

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
