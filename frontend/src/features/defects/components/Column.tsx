import { useId } from 'react';

import { Tick } from '@/components/ui';
import { cn } from '@/lib';
import type { DefectStatus, DefectSummary } from '@/types';

import { label, lines } from '../words';
import { Cards } from './Cards';

type Props = {
  projectId: string;
  status: DefectStatus;
  defects: DefectSummary[];
};

export function Column({ projectId, status, defects }: Props) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col">
      <span aria-hidden className={cn('h-0.75 rounded-inner', lines[status])} />
      <h2 id={id} className="flex items-center gap-2 px-0.5 pt-2.5 pb-2 text-label text-text">
        {label(status)} <Tick value={defects.length} className="font-medium text-text-2" />
      </h2>
      <Cards projectId={projectId} defects={defects} label={label(status)} />
    </section>
  );
}
