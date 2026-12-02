import { type CSSProperties, type ReactNode, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { counted } from '@/lib';

import { IdTag } from '../IdTag';
import { StatusBadge } from '../StatusBadge';

export type Draft = {
  id: string;
  title: string;
  to: string;
  meta?: ReactNode;
};

export type DraftGroup = {
  id: string;
  title: string;
  to: string;
  drafts: Draft[];
};

type Props = {
  label: string;
  unit: string;
  groups: DraftGroup[];
  limit?: number;
};

export function DraftGroups({ label, unit, groups, limit = 6 }: Props) {
  const [all, setAll] = useState(false);
  const total = groups.reduce((sum, group) => sum + group.drafts.length, 0);
  const hidden = all ? 0 : Math.max(0, total - limit);
  const cap = all ? total : limit;
  const starts = groups.map((_, index) =>
    groups.slice(0, index).reduce((sum, group) => sum + group.drafts.length, 0),
  );
  const shown = groups
    .map((group, index) => ({
      ...group,
      first: starts[index] ?? 0,
      drafts: group.drafts.slice(0, Math.max(0, cap - (starts[index] ?? 0))),
    }))
    .filter((group) => group.drafts.length > 0);

  return (
    <section
      aria-label={label}
      className="animate-arrive overflow-clip rounded-panel border border-border bg-surface transition-theme"
    >
      {shown.map((group) => {
        const count = groups.find((entry) => entry.id === group.id)?.drafts.length ?? 0;
        return (
          <div key={group.id} role="group" aria-label={`${group.id} ${group.title}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-border bg-subtle px-4 py-2.5 text-body-sm tablet:px-6">
              <span className="min-w-0">
                <IdTag to={group.to}>{group.id}</IdTag>{' '}
                <span className="font-medium text-text">{group.title}</span>
              </span>
              <span className="text-text-3">{counted(count, unit)}</span>
            </div>
            <ul>
              {group.drafts.map((draft, offset) => {
                const index = group.first + offset;
                return (
                  <li
                    key={draft.id}
                    className="grid min-h-12 grid-cols-[0.75rem_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 border-b border-border px-4 py-2.5 tablet:grid-cols-[0.75rem_4.5rem_minmax(0,1fr)_auto] tablet:px-6"
                  >
                    <span
                      aria-hidden="true"
                      className="size-3 animate-ring-in rounded-full border-2 border-ai bg-surface [animation-delay:calc(160ms+var(--i)*55ms)]"
                      style={{ '--i': index } as CSSProperties}
                    />
                    <IdTag to={draft.to} className="max-tablet:row-start-1">
                      {draft.id}
                    </IdTag>
                    <span className="min-w-0 text-body text-text max-tablet:col-span-2 max-tablet:col-start-2">
                      {draft.title}
                    </span>
                    <span className="flex items-center justify-end gap-2 max-tablet:col-start-3 max-tablet:row-start-1">
                      {draft.meta}
                      <StatusBadge status="ai-draft" />
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {hidden > 0 && (
        <div className="px-4 py-2 tablet:px-6">
          <Button variant="ghost" size="sm" onClick={() => setAll(true)}>
            {`Show ${counted(hidden, `more ${unit}`)}`}
          </Button>
        </div>
      )}
    </section>
  );
}
