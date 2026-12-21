import { useId } from 'react';

import { Panel } from '@/components/ui';
import type { ActivityEntry } from '@/types';

import { ActivityRow } from './ActivityRow';

type Props = {
  projectId: string;
  title: string;
  entries: ActivityEntry[];
  focusId: string | null;
};

export function ActivityDay({ projectId, title, entries, focusId }: Props) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="text-label text-text-2">
        {title}
      </h2>
      <Panel list>
        <ul>
          {entries.map((entry) => (
            <ActivityRow
              key={entry.id}
              projectId={projectId}
              entry={entry}
              focused={entry.id === focusId}
            />
          ))}
        </ul>
      </Panel>
    </section>
  );
}
