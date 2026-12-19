import * as m from 'motion/react-m';
import { Link, useLocation } from 'react-router';

import { Badge } from '@/components/ui';
import { cn, keepFilters, paths } from '@/lib';
import type { RequirementSummary } from '@/types';

type Props = {
  projectId: string;
  requirement: RequirementSummary;
  open: boolean;
};

export function RailRow({ projectId, requirement, open }: Props) {
  const { id, title, status, openFindings } = requirement;
  const sidebarLabel = /[\u0600-\u06FF]/u.test(requirement.text) ? requirement.text : title;
  const { search } = useLocation();

  return (
    <m.li
      layout="position"
      layoutId={`rail-${id}`}
      transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        to={`${paths.requirement(projectId, id)}${keepFilters(search)}`}
        aria-current={open ? 'page' : undefined}
        className={cn(
          'flex min-h-11 flex-col gap-0.5 rounded-control px-2.5 py-2 no-underline transition-colors',
          open ? 'bg-sel' : 'hover:bg-subtle',
        )}
      >
        <span className="flex min-h-4.5 items-center justify-between gap-2">
          <span className={cn('text-id', open ? 'font-medium text-primary' : 'text-text-2')}>
            {id}
          </span>
          <span className="flex items-center gap-1.5">
            {status === 'rejected' && <Badge tone="bad">Rejected</Badge>}
            {openFindings > 0 && (
              <span className="grid size-4.5 place-items-center rounded-full text-micro text-ai-ink ring-1 ring-ai-border ring-inset">
                {openFindings}{' '}
                <span className="sr-only">
                  {openFindings === 1 ? 'open AI finding' : 'open AI findings'}
                </span>
              </span>
            )}
          </span>
        </span>
        <span
          dir="auto"
          className={cn(
            'line-clamp-2 text-body-sm',
            open ? 'font-medium text-text' : 'text-text-2',
          )}
        >
          {sidebarLabel}
        </span>
      </Link>
    </m.li>
  );
}
