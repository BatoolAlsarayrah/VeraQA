import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import { IdTag } from '@/components/domain';
import { activityText, actorName, clock, cn, itemPath, paths } from '@/lib';
import type { ActivityEntry } from '@/types';

type Props = { projectId: string; entry: ActivityEntry; focused?: boolean };

// Teal is only for AI, so a person's SRS upload takes iris where Figma shows teal. Blocked tests
// take ochre, the blocked color everywhere else.
function dot(entry: ActivityEntry) {
  if (entry.actor.type === 'ai') return 'bg-ai';
  if (entry.type === 'blocked') return 'bg-warn-fill';
  if (entry.type === 'defects' || entry.type === 'invalid') return 'bg-bad';
  if (entry.type === 'srs' || entry.type === 'runs') return 'bg-primary';
  return 'bg-ok';
}

function target(projectId: string, entry: ActivityEntry) {
  const { item } = entry;
  if (item.type !== 'file') {
    return {
      label: item.type === 'run' ? `Run ${item.id}` : item.id,
      to: itemPath(projectId, item),
    };
  }
  return {
    label: item.title,
    to:
      entry.action === 'uploaded'
        ? paths.addRequirements(projectId)
        : paths.requirements(projectId),
  };
}

function Sentence({ projectId, entry }: Props) {
  const text = activityText(entry);
  const { label, to } = target(projectId, entry);
  const at = text.indexOf(label);
  if (at < 0) return text;
  const link =
    entry.item.type === 'file' ? (
      <Link
        to={to}
        className="font-semibold wrap-anywhere text-primary no-underline hover:underline"
      >
        {label}
      </Link>
    ) : (
      <IdTag to={to} className="whitespace-nowrap">
        {label}
      </IdTag>
    );

  return (
    <>
      {text.slice(0, at)}
      {link}
      {text.slice(at + label.length)}
    </>
  );
}

export function ActivityRow({ projectId, entry, focused = false }: Props) {
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (focused) ref.current?.focus();
  }, [focused]);

  return (
    <li
      ref={ref}
      tabIndex={focused ? -1 : undefined}
      className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 border-t border-border px-4 py-3 first:border-t-0 focus-visible:-outline-offset-2 tablet:px-6"
    >
      <time dateTime={entry.at} className="text-caption text-text-3 tabular-nums">
        {clock(entry.at)}
      </time>
      <p className="flex items-baseline gap-3 text-body text-text">
        <span
          aria-hidden="true"
          className={cn('size-2.5 shrink-0 translate-y-px rounded-full', dot(entry))}
        />
        <span className="min-w-0">
          <span className="font-semibold">{actorName(entry)}</span>{' '}
          <Sentence projectId={projectId} entry={entry} />
        </span>
      </p>
    </li>
  );
}
