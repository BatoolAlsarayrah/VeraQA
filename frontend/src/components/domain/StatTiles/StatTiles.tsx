import { useEffect, useState } from 'react';

import { cn } from '@/lib';

export type Stat = {
  value: number;
  of?: number;
  label: string;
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

function Tile({ value, of, label, warn = false }: Stat) {
  const shown = useCountUp(value);
  const full = of === undefined ? String(value) : `${String(value)} of ${String(of)}`;

  return (
    <li className="flex flex-col gap-1 rounded-panel border border-border bg-surface px-4 py-4 transition-theme tablet:px-6 tablet:py-5">
      <span
        aria-hidden="true"
        className={cn('text-metric tabular-nums', warn ? 'text-warn' : 'text-text')}
      >
        {of === undefined ? shown : `${String(shown)} of ${String(of)}`}
      </span>
      <span aria-hidden="true" className="text-body-sm text-text-2">
        {label}
      </span>
      <span className="sr-only">{`${full} ${label}`}</span>
    </li>
  );
}

export function StatTiles({ stats }: { stats: Stat[] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-4">
      {stats.map((stat) => (
        <Tile key={stat.label} {...stat} />
      ))}
    </ul>
  );
}
