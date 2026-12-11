import * as m from 'motion/react-m';
import { Link, useLocation } from 'react-router';

import { RowMarker, StatusBadge } from '@/components/domain';
import { cn, keepFilters, paths } from '@/lib';
import type { TestCaseSummary } from '@/types';

type Props = {
  projectId: string;
  testCase: TestCaseSummary;
  open: boolean;
  recent: boolean;
};

const markers = {
  'pending-review': 'draft',
  approved: 'approved-case',
  rejected: 'rejected',
} as const;

export function CaseRow({ projectId, testCase, open, recent }: Props) {
  const { id, title, status, lastResult } = testCase;
  const { search } = useLocation();

  return (
    <m.li
      layout="position"
      layoutId={`case-${id}`}
      transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
      className="border-t border-border"
    >
      <Link
        to={`${paths.testCase(projectId, id)}${keepFilters(search)}`}
        aria-current={open ? 'page' : undefined}
        className={cn(
          'grid grid-cols-[0.75rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 no-underline transition-colors @min-[26rem]:grid-cols-[0.75rem_4.5rem_minmax(0,1fr)_5.5rem]',
          open ? 'bg-sel' : 'hover:bg-subtle',
        )}
      >
        <RowMarker state={markers[status]} className={cn('mt-1.5', recent && 'animate-mark-pop')} />
        <span
          className={cn('text-id leading-6', open ? 'font-medium text-primary' : 'text-text-2')}
        >
          {id}
        </span>
        <span className="col-start-2 flex min-w-0 flex-col items-start gap-1.5 @min-[26rem]:col-start-3 @min-[26rem]:row-start-1">
          <span className={cn('text-body', open ? 'font-medium text-text' : 'text-text')}>
            {title}
          </span>
          {status !== 'approved' && <StatusBadge status={status} ai />}
        </span>
        <span className="col-start-3 row-start-1 justify-self-end pt-0.5 @min-[26rem]:col-start-4 @min-[26rem]:justify-self-start">
          {status === 'approved' && <StatusBadge status={lastResult} />}
        </span>
      </Link>
    </m.li>
  );
}
