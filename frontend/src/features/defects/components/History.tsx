import { TextWithIds } from '@/components/domain';
import { Panel } from '@/components/ui';
import { when } from '@/lib';
import type { Defect } from '@/types';

import { historyLines, retestSummary, showsNote } from '../next';

export function History({ defect }: { defect: Defect }) {
  const summary = retestSummary(defect);
  const lines = historyLines(defect);

  return (
    <Panel
      title="History and retests"
      actions={summary && <span className="text-body-sm text-text-2">{summary}</span>}
    >
      <ol className="flex flex-col gap-3.5">
        {lines.map(({ event, text }) => (
          <li key={`${event.at}-${event.action}`} className="flex animate-settle flex-col gap-0.5">
            <p className="text-body-sm text-text">
              <span className="font-semibold">{event.actor.name}</span>{' '}
              <TextWithIds>{text}</TextWithIds>
            </p>
            {event.note && showsNote(event) && (
              <p className="text-body-sm text-text">
                <TextWithIds>{event.note}</TextWithIds>
              </p>
            )}
            <p className="text-caption text-text-2">{when(event.at)}</p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
