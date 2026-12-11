import { cn } from '@/lib';

import type { Stop } from '../line';
import { Dot, StopLink, StopText } from './TraceStop';

const stems = { line: 'border-line', bad: 'border-st-bad', muted: 'border-border-2' };

function Branch({ stop }: { stop: Stop }) {
  const first = stop.children[0];
  return (
    <li className="relative flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-6 w-8 shrink-0 items-center justify-center">
          <Dot stop={stop} />
        </span>
        <StopLink stop={stop}>
          <StopText stop={stop} />
        </StopLink>
      </div>
      {first && (
        <ol className={cn('ml-3.5 flex flex-col gap-4 border-l-4 pl-2', stems[first.tone])}>
          {stop.children.map((child) => (
            <Branch key={child.key} stop={child} />
          ))}
        </ol>
      )}
    </li>
  );
}

// On phones the same line runs top to bottom: each stop's children hang off a stem in the color
// of the line to its first child.
export function TraceTree({ root }: { root: Stop }) {
  return (
    <section
      aria-label={`Trace for ${root.id}`}
      className="animate-arrive rounded-panel bg-rail p-4 shadow-card transition-theme"
    >
      <ol>
        <Branch stop={root} />
      </ol>
    </section>
  );
}
