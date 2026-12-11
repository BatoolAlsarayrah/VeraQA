import { useId } from 'react';

import { Tick } from '@/components/ui';
import { cn } from '@/lib';
import type { DefectStatus, DefectSummary } from '@/types';

import { useBoard } from '../board';
import { label, lines } from '../words';
import { Cards } from './Cards';
import { dropClass } from './dropState';

type Props = {
  projectId: string;
  status: DefectStatus;
  defects: DefectSummary[];
};

export function Column({ projectId, status, defects }: Props) {
  const id = useId();
  const { useDrop } = useBoard();
  const { node, state } = useDrop(status);

  return (
    <section
      ref={node}
      aria-labelledby={id}
      className={cn(
        'flex min-w-0 flex-col rounded-control transition-[opacity,background-color,outline-color] duration-150',
        dropClass[state],
      )}
    >
      <span aria-hidden className={cn('h-0.75 rounded-inner', lines[status])} />
      <h2 id={id} className="flex items-center gap-2 px-0.5 pt-2.5 pb-2 text-label text-text">
        {label(status)} <Tick value={defects.length} className="font-medium text-text-2" />
      </h2>
      <Cards projectId={projectId} defects={defects} label={label(status)} />
    </section>
  );
}
