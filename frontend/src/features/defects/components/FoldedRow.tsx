import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useId } from 'react';

import { Tick } from '@/components/ui';
import { cn } from '@/lib';
import type { DefectStatus, DefectSummary } from '@/types';

import { useBoard } from '../board';
import { label, lines } from '../words';
import { DefectCard } from './DefectCard';
import { dropClass } from './dropState';

type Props = {
  projectId: string;
  status: DefectStatus;
  defects: DefectSummary[];
  open: boolean;
  onToggle: () => void;
};

export function FoldedRow({ projectId, status, defects, open, onToggle }: Props) {
  const id = useId();
  const { useDrop } = useBoard();
  const { node, state } = useDrop(status);
  const name = label(status);
  const word = name.toLowerCase();
  const shown = open && defects.length > 0;

  return (
    <section
      ref={node}
      aria-labelledby={`${id}-title`}
      className={cn(
        'flex min-w-0 flex-col rounded-control bg-subtle transition-[opacity,background-color,outline-color] duration-150',
        shown ? 'basis-full' : 'flex-1 basis-64',
        dropClass[state],
      )}
    >
      <span aria-hidden className={cn('h-0.75 rounded-inner', lines[status])} />
      <div className="flex min-h-11 items-center justify-between gap-3 px-3">
        <h2 id={`${id}-title`} className="flex items-center gap-2 text-label text-text">
          {name} <Tick value={defects.length} className="font-medium text-text-2" />
        </h2>
        {defects.length === 0 ? (
          <span className="text-label text-text-2">Nothing here</span>
        ) : (
          <button
            type="button"
            data-fold={status}
            aria-expanded={shown}
            aria-controls={shown ? `${id}-cards` : undefined}
            onClick={onToggle}
            className="-mr-2 min-h-9 cursor-pointer rounded-control px-2 text-label text-primary hover:underline"
          >
            {shown ? `Hide ${word}` : `Show ${String(defects.length)} ${word}`}
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {shown && (
          <m.div
            key="cards"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <ul
              id={`${id}-cards`}
              aria-label={name}
              className="grid grid-cols-5 gap-x-7 gap-y-1.5 px-1.5 pt-0.5 pb-1.5"
            >
              {defects.map((defect) => (
                <DefectCard key={defect.id} projectId={projectId} defect={defect} />
              ))}
            </ul>
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
}
