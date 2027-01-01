import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router';

import { Icon, PriorityBadge, RowMarker, StatusBadge } from '@/components/domain';
import { LinkButton } from '@/components/ui';
import { useSession } from '@/hooks';
import { cn, counted, keepFilters, paths } from '@/lib';
import type { Scenario, ScenarioSummary } from '@/types';

import { CaseLines } from './CaseLines';
import { RowDecision } from './RowDecision';

type Props = {
  projectId: string;
  scenario: ScenarioSummary;
  canDecide: boolean;
  canManage: boolean;
  canEdit: boolean;
  recent: boolean;
  focus: boolean;
  onFocused: () => void;
  onDecided: (scenario: Scenario) => void;
};

const markers = { 'pending-review': 'draft', approved: 'approved', rejected: 'rejected' } as const;

export function ScenarioRow({
  projectId,
  scenario,
  canDecide,
  canManage,
  canEdit,
  recent,
  focus,
  onFocused,
  onDecided,
}: Props) {
  const casesId = useId();
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const { id, title, type, priority, status, testCases } = scenario;
  const { search } = useLocation();
  const pending = status === 'pending-review';
  const canReview = canDecide && (canManage || scenario.assignee?.id === user.id);

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-4 py-3 @min-[60rem]:col-span-full @min-[60rem]:grid @min-[60rem]:grid-cols-subgrid @min-[60rem]:gap-y-3">
      <RowMarker state={markers[status]} className={cn(recent && 'animate-mark-pop')} />
      <span className="text-id text-text-2">{id}</span>
      <Link
        to={`${paths.scenario(projectId, id)}${keepFilters(search)}`}
        className="min-w-[min(100%,12rem)] flex-1 text-body text-text no-underline hover:underline"
      >
        {title}
      </Link>
      <div className="flex basis-full flex-wrap items-center gap-x-4 gap-y-2 pl-6 text-body-sm text-text-2 @min-[60rem]:contents">
        <span>{type === 'negative' ? 'Negative' : 'Positive'}</span>
        <span className="@min-[60rem]:min-w-16">
          {priority && <PriorityBadge level={priority} />}
        </span>
        {testCases.length > 0 ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={casesId}
            onClick={() => setOpen((value) => !value)}
            className="-mx-1.5 inline-flex min-h-9 items-center gap-1 justify-self-start rounded-control px-1.5 text-text-2 hover:bg-subtle hover:text-text tablet:min-h-8"
          >
            {counted(testCases.length, 'test case')}
            <Icon
              name="chevron-left"
              size={14}
              className={cn('transition-transform duration-200', open ? 'rotate-90' : '-rotate-90')}
            />
          </button>
        ) : (
          <span>No test cases yet</span>
        )}
      </div>
      {(pending || status === 'rejected') && (
        <div className="flex basis-full flex-wrap items-center justify-end gap-x-3 gap-y-2 pl-6 @min-[60rem]:pl-0">
          <StatusBadge status={status} ai className="max-tablet:mr-auto" />
          {pending && !canReview && canEdit && (
            <LinkButton
              size="sm"
              to={`${paths.scenario(projectId, id)}?${[keepFilters(search).slice(1), 'edit'].filter(Boolean).join('&')}`}
              aria-label={`Edit ${id}`}
            >
              Edit
            </LinkButton>
          )}
          {pending && canReview && (
            <RowDecision
              projectId={projectId}
              id={id}
              focus={focus}
              onFocused={onFocused}
              onDecided={onDecided}
            />
          )}
        </div>
      )}
      {open && <CaseLines projectId={projectId} id={casesId} cases={testCases} />}
    </li>
  );
}
