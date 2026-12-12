import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { cn } from '@/lib';

import { COLUMNS, type Stop, type Word } from '../line';

const wordClass: Record<Word, string> = {
  ok: 'text-st-ok',
  bad: 'text-st-bad',
  warn: 'text-st-warn',
  plain: 'text-on-rail',
  muted: 'text-on-rail-2',
};

// The Node Rule: done is a solid disc in the line's color, not run is a grey ring with no fill,
// failed is a solid clay disc. Defects are rings around a dot, so they read as the end of a line.
export function Dot({ stop, className }: { stop: Stop; className?: string }) {
  const { kind, tone } = stop;
  const edge = tone === 'bad' ? 'border-st-bad' : 'border-line';
  const fill = tone === 'bad' ? 'bg-st-bad' : 'bg-line';
  return (
    <span
      aria-hidden
      data-dot={stop.key}
      className={cn(
        'relative grid shrink-0 place-items-center rounded-full',
        kind === 'requirement' ? 'size-8' : 'size-5',
        tone === 'muted' && 'border-2 border-border-2 bg-rail',
        tone !== 'muted' && (kind === 'defect' ? cn(edge, 'border-4 bg-rail') : cn(edge, fill)),
        className,
      )}
    >
      {kind === 'defect' && <span className={cn('size-1.5 rounded-full', fill)} />}
    </span>
  );
}

export function StopText({ stop, dot }: { stop: Stop; dot?: ReactNode }) {
  return (
    <>
      <span className="font-mono text-body-sm text-on-rail group-hover:underline">{stop.id}</span>
      {dot}
      <span className="text-body-sm text-on-rail">{stop.title}</span>
      {stop.status && (
        <span className={cn('text-body-sm font-semibold', wordClass[stop.status.word])}>
          {stop.status.text}
        </span>
      )}
      {stop.note && <span className="text-caption text-on-rail-2">{stop.note}</span>}
    </>
  );
}

// The parts are stacked spans, which screen readers can run together, so the name is spelled out.
function spoken({ kind, id, more, title, status, note }: Stop) {
  const what = COLUMNS.find((each) => each.kind === kind)?.one ?? '';
  const named = more ? `${id}, ${more}` : id;
  return [`${what} ${named}: ${title}`, status?.text, note].filter(Boolean).join(', ');
}

export function StopLink({ stop, children }: { stop: Stop; children: ReactNode }) {
  return (
    <Link
      to={stop.to}
      aria-label={spoken(stop)}
      className="group flex min-w-0 flex-col gap-1 rounded-inner text-on-rail no-underline"
    >
      {children}
    </Link>
  );
}
