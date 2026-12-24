import { PriorityBadge } from '@/components/domain';
import { Panel } from '@/components/ui';
import type { Priority, Report } from '@/types';

// The Severity Rule: Critical clay, High clay at 45%, Medium ochre, Low quiet text.
const fills: Record<Priority, string> = {
  critical: 'bg-bad-fill',
  high: 'bg-bad-fill/45',
  medium: 'bg-warn-fill',
  low: 'bg-text-3',
};

const levels: Priority[] = ['critical', 'high', 'medium', 'low'];

export function SeverityList({ counts }: { counts: Report['openDefects'] }) {
  const top = Math.max(1, ...levels.map((level) => counts[level]));

  return (
    <Panel title="Open defects by severity">
      <ul className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3">
        {levels.map((level) => (
          <li key={level} className="contents">
            <PriorityBadge level={level} className="justify-self-start" />
            <span aria-hidden="true" className="h-2 overflow-hidden rounded-pill bg-neutral-bg">
              <span
                className={`block h-full rounded-pill ${fills[level]}`}
                style={{ width: `${String((counts[level] / top) * 100)}%` }}
              />
            </span>
            <span className="text-right text-label text-text tabular-nums">{counts[level]}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
