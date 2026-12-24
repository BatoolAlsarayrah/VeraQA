import { Panel } from '@/components/ui';
import { roleLabels } from '@/lib';
import type { Report } from '@/types';

type Props = { rows: Report['workload']; className?: string };

export function Workload({ rows, className }: Props) {
  const busy = rows.filter((row) => row.total > 0 || row.done > 0);

  return (
    <Panel title="Team workload" className={className}>
      {busy.length === 0 ? (
        <p className="text-text-2">Nobody has work assigned yet.</p>
      ) : (
        <ul className="-my-3">
          {busy.map((row) => (
            <li
              key={row.person.id}
              className="flex items-center justify-between gap-4 border-t border-border py-3 first:border-t-0"
            >
              <span className="flex min-w-0 flex-col">
                <span className="text-body-strong wrap-anywhere text-text">{row.person.name}</span>
                <span className="text-caption text-text-2">{roleLabels[row.role]}</span>
              </span>
              <span className="shrink-0 text-body-sm text-text tabular-nums">
                {`${String(row.done)} of ${String(row.total)} done`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
