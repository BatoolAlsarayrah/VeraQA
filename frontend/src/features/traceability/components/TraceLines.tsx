import { useLayoutEffect, useState } from 'react';

import { cn } from '@/lib';

import type { Placed, Tone } from '../line';

type Segment = { key: string; d: string; tone: Tone; fork: [number, number] | null; delay: number };

type Props = { placed: Placed[]; box: HTMLElement | null };

const strokes: Record<Tone, string> = {
  line: 'stroke-line',
  bad: 'stroke-st-bad',
  muted: 'stroke-border-2',
};

// A branch leaves its parent's row, bends down on a 45° corner, and comes back level just
// before the child, like the prototype's tube map.
function route(x1: number, y1: number, x2: number, y2: number) {
  if (Math.abs(y2 - y1) < 1) return { d: `M${x1} ${y1}H${x2}`, fork: null };
  const bend = Math.min(24, (y2 - y1) / 2);
  const fork = Math.max(x1 + 16, x2 - Math.min(64, (x2 - x1) * 0.45));
  const d = `M${x1} ${y1}H${fork}L${fork + bend} ${y1 + bend}V${y2 - bend}L${fork + 2 * bend} ${y2}H${x2}`;
  return { d, fork: [fork, y1] as [number, number] };
}

function measure(box: HTMLElement, placed: Placed[]): Segment[] {
  const origin = box.getBoundingClientRect();
  const centre = (key: string) => {
    const dot = box.querySelector(`[data-dot="${CSS.escape(key)}"]`);
    if (!dot) return null;
    const rect = dot.getBoundingClientRect();
    return [rect.left + rect.width / 2 - origin.left, rect.top + rect.height / 2 - origin.top];
  };
  return placed.flatMap(({ stop, parent, column }) => {
    const from = parent && centre(parent.key);
    const to = centre(stop.key);
    if (!from || !to) return [];
    const [x1 = 0, y1 = 0] = from;
    const [x2 = 0, y2 = 0] = to;
    return [{ key: stop.key, tone: stop.tone, delay: column, ...route(x1, y1, x2, y2) }];
  });
}

export function TraceLines({ placed, box }: Props) {
  const [segments, setSegments] = useState<Segment[]>([]);

  useLayoutEffect(() => {
    if (!box) return;
    const draw = () => setSegments(measure(box, placed));
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(box);
    return () => observer.disconnect();
  }, [box, placed]);

  // Lines not yet reached go underneath, so a healthy or failing line is never crossed by grey.
  const ordered = [...segments].sort(
    (a, b) => Number(b.tone === 'muted') - Number(a.tone === 'muted'),
  );

  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {ordered.map((segment) => (
        <path
          key={segment.key}
          d={segment.d}
          pathLength={1}
          strokeDasharray="1"
          style={{ animationDelay: `${String(segment.delay * 0.12)}s` }}
          className={cn(
            'animate-trace fill-none',
            strokes[segment.tone],
            segment.tone === 'muted' ? 'stroke-[3]' : 'stroke-[6]',
          )}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {segments.map(
        (segment) =>
          segment.fork && (
            <circle
              key={`fork-${segment.key}`}
              cx={segment.fork[0]}
              cy={segment.fork[1]}
              r={6}
              className="animate-fade-in fill-rail stroke-line stroke-[3]"
            />
          ),
      )}
    </svg>
  );
}
