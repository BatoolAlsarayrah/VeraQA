import { useMemo, useState } from 'react';

import { COLUMNS, place, type Stop } from '../line';
import { TraceLines } from './TraceLines';
import { Dot, StopLink, StopText } from './TraceStop';

// Stops are listed in reading order, branch by branch, and the grid puts each one in its column
// and row; the lines are drawn over the grid from where the dots land.
export function TraceMap({ root }: { root: Stop }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const { placed, rows } = useMemo(() => place(root), [root]);

  return (
    <section
      aria-label={`Trace for ${root.id}`}
      className="animate-arrive rounded-panel bg-rail px-6 pt-5 pb-8 shadow-card transition-theme"
    >
      <div aria-hidden className="grid grid-cols-5 gap-x-4 pb-4">
        {COLUMNS.map((column) => (
          <p key={column.kind} className="text-label text-on-rail-2">
            {column.heading}
          </p>
        ))}
      </div>
      <div ref={setBox} className="relative">
        <TraceLines placed={placed} box={box} />
        <ol
          className="relative grid grid-cols-5 gap-x-4 gap-y-8"
          style={{ gridTemplateRows: `repeat(${String(rows)}, auto)` }}
        >
          {placed.map(({ stop, row, column }) => (
            <li
              key={stop.key}
              className="min-w-0 pr-12"
              style={{ gridRow: row + 1, gridColumn: column + 1 }}
            >
              <StopLink stop={stop}>
                <StopText
                  stop={stop}
                  dot={
                    <span className="flex h-8 items-center">
                      <Dot stop={stop} />
                    </span>
                  }
                />
              </StopLink>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
