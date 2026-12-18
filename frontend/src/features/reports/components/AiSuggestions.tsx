import { Panel } from '@/components/ui';
import { cn } from '@/lib';
import type { Report } from '@/types';

import { Stack } from './Stack';

export function AiSuggestions({ counts }: { counts: Report['ai'] }) {
  const parts = [
    { label: 'Accepted as is', value: counts.accepted, color: 'bg-ai' },
    { label: 'Edited first', value: counts.edited, color: 'bg-ai-border' },
    { label: 'Rejected', value: counts.rejected, color: 'bg-text-3' },
  ];
  const total = counts.accepted + counts.edited + counts.rejected;

  return (
    <Panel title="AI suggestions" description="What reviewers did with what the AI drafted.">
      {total === 0 ? (
        <p className="text-text-2">Nothing the AI drafted has been reviewed yet.</p>
      ) : (
        <>
          <Stack className="h-3 rounded-inner" parts={parts} />
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {parts.map((part) => (
              <li key={part.label} className="flex flex-col">
                <span className="text-title text-text tabular-nums">{part.value}</span>
                <span className="flex items-center gap-1.5 text-caption text-text-2">
                  <span aria-hidden="true" className={cn('size-2 rounded-full', part.color)} />
                  {part.label}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
