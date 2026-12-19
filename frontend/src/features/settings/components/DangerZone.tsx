import { useId } from 'react';

import type { Settings } from '@/types';

import { ChangeManager } from './ChangeManager';
import { DeleteProject } from './DeleteProject';

type Props = { projectId: string; settings: Settings; onHandedOver: () => void };

export function DangerZone({ projectId, settings, onHandedOver }: Props) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="mt-6 flex flex-col gap-3">
      <h2 id={id} className="text-title text-bad">
        Danger zone
      </h2>
      <div className="rounded-panel border border-bad-border bg-surface transition-theme">
        <ChangeManager projectId={projectId} onHandedOver={onHandedOver} />
        <DeleteProject projectId={projectId} name={settings.name} counts={settings.counts} />
      </div>
    </section>
  );
}
