import { useEffect, useState } from 'react';

import { cn } from '@/lib';

import { TextWithIds } from '../TextWithIds';

export type Stat = {
  value: number | null;
  of?: number;
  unit?: '%';
  label: string;
  note?: string;
  warn?: boolean;
};

const COUNT_UP = 620;

function useCountUp(target: number) {
  const reduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [value, setValue] = useState(reduce ? target : 0);

  useEffect(() => {
    if (reduce) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / COUNT_UP);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, reduce]);

  return reduce ? target : value;
}

function Tile({
  value,
  of,
  unit,
  label,
  note,
  warn = false,
  joined,
}: Stat & {
  joined: boolean;
}) {
  const shown = useCountUp(value ?? 0);
  const text = (count: number) =>
    of === undefined ? `${String(count)}${unit ?? ''}` : `${String(count)} of ${String(of)}`;
  const full = value === null ? 'none yet' : text(value);

  return (
    <li
      className={cn(
        'flex flex-col gap-1 bg-surface px-4 py-4 transition-theme tablet:px-6 tablet:py-5',
        joined ? 'min-w-0 flex-1 basis-44' : 'rounded-panel border border-border',
      )}
    >
      {joined && (
        <span aria-hidden="true" className="text-label text-text-2">
          {label}
        </span>
      )}
      <span
        aria-hidden="true"
        className={cn('text-metric tabular-nums', warn ? 'text-warn' : 'text-text')}
      >
        {value === null ? '—' : text(shown)}
      </span>
      {!joined && (
        <span aria-hidden="true" className="text-body-sm text-text-2">
          {label}
        </span>
      )}
      {note && (
        <span aria-hidden="true" className="text-caption text-text-2">
          <TextWithIds>{note}</TextWithIds>
        </span>
      )}
      <span className="sr-only">
        {joined ? `${label}: ${full}.` : `${full} ${label}`}
        {note && ` ${note}.`}
      </span>
    </li>
  );
}

type Props = { stats: Stat[]; joined?: boolean; label?: string };

// Joined tiles share one panel: the 1px gaps show the border color behind them, so the dividers
// follow the tiles as they wrap, and the last row stretches so no empty cell shows.
export function StatTiles({ stats, joined = false, label }: Props) {
  return (
    <ul
      aria-label={label}
      className={cn(
        joined
          ? 'flex flex-wrap gap-px overflow-hidden rounded-panel border border-border bg-border'
          : 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-4',
      )}
    >
      {stats.map((stat) => (
        <Tile key={stat.label} {...stat} joined={joined} />
      ))}
    </ul>
  );
}
