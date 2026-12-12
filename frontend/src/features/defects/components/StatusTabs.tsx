import { type KeyboardEvent, useEffect, useRef } from 'react';

import { Tick } from '@/components/ui';
import { cn } from '@/lib';
import type { DefectStatus } from '@/types';

import { label, panelId, STATUSES, tabId } from '../words';

type Props = {
  value: DefectStatus;
  counts: Record<DefectStatus, number>;
  onChange: (status: DefectStatus) => void;
};

export function StatusTabs({ value, counts, onChange }: Props) {
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current
      ?.querySelector(`#${tabId(value)}`)
      ?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [value]);

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    const current = STATUSES.indexOf(value);
    const moves: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: STATUSES.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const status = STATUSES[(next + STATUSES.length) % STATUSES.length];
    if (!status) return;
    onChange(status);
    list.current?.querySelector<HTMLButtonElement>(`#${tabId(status)}`)?.focus();
  }

  return (
    <div
      ref={list}
      role="tablist"
      aria-label="Defects by status"
      className="-mx-4 flex snap-x scroll-px-4 [scrollbar-width:none] gap-1 overflow-x-auto border-b border-border px-4"
    >
      {STATUSES.map((status) => {
        const selected = status === value;
        return (
          <button
            key={status}
            id={tabId(status)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(status)}
            onKeyDown={handleKey}
            className={cn(
              'relative flex min-h-11 shrink-0 cursor-pointer snap-start items-center gap-1.5 px-2.5 text-label whitespace-nowrap',
              selected ? 'text-text' : 'text-text-2',
            )}
          >
            {label(status)} <Tick value={counts[status]} className="font-medium text-text-2" />
            {selected && (
              <span
                aria-hidden
                className="absolute inset-x-2.5 bottom-0 h-0.5 origin-center animate-tab-line rounded-t-inner bg-primary"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
