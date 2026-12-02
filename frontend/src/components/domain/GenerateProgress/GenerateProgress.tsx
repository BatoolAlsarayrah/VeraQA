import { useEffect, useState } from 'react';

import { cn, counted, timeLeft } from '@/lib';

import { IdTag } from '../IdTag';

export type ProgressItem = {
  id: string;
  title: string;
  progress: 'waiting' | 'running' | 'done';
  drafted: number;
};

type Props = {
  items: ProgressItem[];
  noun: string;
  finished: string;
  drafting: string;
  unit: string;
  empty: string;
  progress: number;
  startedAt: string;
};

const DONE_SHOWN = 3;
const WAITING_SHOWN = 4;

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function GenerateProgress({
  items,
  noun,
  finished,
  drafting,
  unit,
  empty,
  progress,
  startedAt,
}: Props) {
  const now = useNow();
  const [doneAtStart] = useState(
    () => new Set(items.filter((item) => item.progress === 'done').map((item) => item.id)),
  );
  const done = items.filter((item) => item.progress === 'done');
  const current = items.find((item) => item.progress === 'running');
  const waiting = items.filter((item) => item.progress === 'waiting');
  const shownDone = done.slice(-DONE_SHOWN);
  const shownWaiting = waiting.slice(0, WAITING_SHOWN);
  const shown = [...shownDone, ...(current ? [current] : []), ...shownWaiting];
  const hiddenDone = done.length - shownDone.length;
  const hiddenWaiting = waiting.length - shownWaiting.length;
  const left = timeLeft(startedAt, progress, now);
  const count = `${String(done.length)} of ${counted(items.length, noun)} ${finished}`;

  function result(item: ProgressItem) {
    if (item.progress === 'running') return drafting;
    if (item.progress === 'waiting') return 'Waiting';
    return item.drafted ? counted(item.drafted, unit) : empty;
  }

  return (
    <section
      aria-label="Progress"
      className="flex min-w-0 flex-col overflow-clip rounded-panel border border-border bg-surface transition-theme"
    >
      <div className="flex flex-col gap-3 px-4 py-4 tablet:px-6 tablet:py-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-body-strong text-text">{count}</p>
          {left && <p className="text-body-sm text-text-2">{left}</p>}
        </div>
        <div
          role="progressbar"
          aria-label={count}
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-valuenow={done.length}
          className="h-1.5 overflow-hidden rounded-full bg-neutral-bg"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-600 ease-standard"
            style={{ width: `${String(Math.round(progress * 1000) / 10)}%` }}
          />
        </div>
      </div>
      <ol className="flex flex-col">
        {hiddenDone > 0 && (
          <li className="border-t border-border px-4 py-2.5 text-body-sm text-text-3 tablet:px-6">
            {`+ ${String(hiddenDone)} already ${finished}`}
          </li>
        )}
        {shown.map((item) => {
          const popped = item.progress === 'done' && !doneAtStart.has(item.id);
          return (
            <li
              key={item.id}
              aria-current={item.progress === 'running' ? 'step' : undefined}
              className={cn(
                'grid min-h-12 grid-cols-[0.75rem_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-0.5 border-t border-border px-4 py-3 transition-colors duration-300 ease-standard tablet:grid-cols-[0.75rem_4.5rem_minmax(0,1fr)_auto] tablet:px-6',
                item.progress === 'running' && 'bg-sel',
                item.progress === 'waiting' && 'text-text-3',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-3 rounded-full transition-[background-color,border-color] duration-400 ease-standard',
                  item.progress === 'done' && 'bg-primary',
                  popped && 'animate-mark-pop',
                  item.progress === 'running' &&
                    'animate-breathe border-2 border-primary bg-surface',
                  item.progress === 'waiting' && 'border-2 border-border-2 bg-surface',
                )}
              />
              <IdTag className="max-tablet:col-start-2 max-tablet:row-start-1">{item.id}</IdTag>
              <span className="min-w-0 text-body max-tablet:col-span-2 max-tablet:col-start-2">
                {item.title}
              </span>
              <span
                key={item.progress}
                className={cn(
                  'text-right text-body-sm max-tablet:col-start-3 max-tablet:row-start-1',
                  item.progress === 'running' && 'font-semibold text-primary',
                  item.progress === 'done' &&
                    (item.drafted ? 'text-text-2' : 'font-semibold text-warn'),
                  popped && 'animate-tick',
                )}
              >
                {result(item)}
              </span>
            </li>
          );
        })}
        {hiddenWaiting > 0 && (
          <li className="border-t border-border px-4 py-2.5 text-body-sm text-text-3 tablet:px-6">
            {`+ ${String(hiddenWaiting)} more waiting`}
          </li>
        )}
      </ol>
    </section>
  );
}
