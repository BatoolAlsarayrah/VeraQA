import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router';

import { ApproveAll } from '@/components/domain';
import { PageHeader, usePhoneDetail } from '@/components/layout';
import { EmptyState, LinkButton, Panel, Skeleton } from '@/components/ui';
import { GenerateScenarios } from '@/features/scenarios';
import { useCan, useMediaQuery, useReview, useSession } from '@/hooks';
import { counted, paths } from '@/lib';
import type { RequirementSummary } from '@/types';

import { approveAll, markApproved, refresh, requirementsQuery, returnToReview } from '../api';
import { RequirementPanel } from '../components/RequirementPanel';
import { type RailTab, RequirementRail } from '../components/RequirementRail';
import { ReviewDone } from '../components/ReviewDone';

function lede(items: RequirementSummary[]) {
  const open = items
    .filter((item) => item.status === 'pending-review')
    .reduce((sum, item) => sum + item.openFindings, 0);
  const findings = open
    ? `${counted(open, 'AI finding')} still open.`
    : 'No AI findings left open.';
  return `${counted(items.length, 'requirement')}. ${findings}`;
}

function readyDetails(ready: number, others: number) {
  const first = ready === 1 ? 'It has no open AI findings.' : 'These have no open AI findings.';
  if (others === 0) return first;
  return `${first} ${others === 1 ? 'The other one stays' : `The other ${String(others)} stay`} pending review.`;
}

export function RequirementsPage() {
  const { projectId = '', requirementId } = useParams();
  const canUpload = useCan('upload');
  const canUseAI = useCan('ai');
  const canReanalyze = useCan('reanalyze');
  const canDecide = useCan('approve');
  const canManage = useCan('manage');
  const canApproveAll = useCan('approve-all');
  const { user } = useSession();
  const wide = useMediaQuery('(min-width: 901px)');
  const list = useQuery(requirementsQuery(projectId));
  const [tab, setTab] = useState<RailTab>('pending');
  usePhoneDetail(!wide && Boolean(requirementId));

  const items = list.data?.items ?? [];
  const pending = items.filter((item) => item.status === 'pending-review');
  const pendingForMe = pending.filter((item) => canManage || item.assignee?.id === user.id);
  const ready = pendingForMe.filter((item) => item.openFindings === 0).length;
  const approvedIds = items.filter((item) => item.status === 'approved').map((item) => item.id);
  const approved = approvedIds.length;
  const done = list.isSuccess && items.length > 0 && pending.length === 0;
  const openId = requirementId ?? (wide ? (pendingForMe[0]?.id ?? pending[0]?.id ?? null) : null);
  const review = useReview({
    items,
    openId,
    noun: 'requirement',
    path: (id) => (id ? paths.requirement(projectId, id) : paths.requirements(projectId)),
    returnToReview: (id) => returnToReview(projectId, id),
    approveAll: () => approveAll(projectId),
    markApproved: (id) => markApproved(projectId, id),
    refresh: () => refresh(projectId),
  });

  const actions = (
    <>
      {canApproveAll && (
        <ApproveAll
          label="Approve all without findings"
          count={ready}
          noun="requirement"
          details={readyDetails(ready, pendingForMe.length - ready)}
          onConfirm={review.approveReady}
        />
      )}
      {canUpload && <LinkButton to={paths.addRequirements(projectId)}>Add requirements</LinkButton>}
      {canUseAI && <GenerateScenarios projectId={projectId} approved={approvedIds} />}
    </>
  );

  const panel = (id: string) => (
    <RequirementPanel
      projectId={projectId}
      id={id}
      meId={user.id}
      canDecide={canDecide}
      canManage={canManage}
      canUseAI={canUseAI}
      canReanalyze={canReanalyze}
      next={review.next(id)}
      focus={review.focusId === id}
      onFocused={review.focused}
      onDecided={review.decided}
      onSkip={() => review.skip(id)}
    />
  );
  const notice = (
    <p role="status" className="sr-only">
      {review.notice}
    </p>
  );

  if (requirementId && !wide) {
    return (
      <>
        {notice}
        {panel(requirementId)}
      </>
    );
  }

  return (
    <>
      {notice}
      <PageHeader
        title="Requirements"
        lede={list.isSuccess && items.length > 0 ? lede(items) : undefined}
        actions={actions}
      />
      {list.isPending && (
        <Panel>
          <Skeleton lines={6} />
        </Panel>
      )}
      {list.isError && (
        <Panel>
          <p className="text-text-2">
            Requirements couldn’t load. Check your connection, then try again.
          </p>
        </Panel>
      )}
      {list.isSuccess && items.length === 0 && (
        <Panel>
          <EmptyState
            title="No requirements yet"
            action={
              canUpload && (
                <LinkButton variant="primary" to={paths.addRequirements(projectId)}>
                  Add requirements
                </LinkButton>
              )
            }
          >
            {canUpload
              ? 'Upload the SRS or type the requirements in. The AI splits them up for your review.'
              : 'Requirements show up here once the SRS is uploaded and analyzed.'}
          </EmptyState>
        </Panel>
      )}
      {items.length > 0 && (
        <div className="grid items-start gap-5 tablet:grid-cols-[minmax(15rem,18.75rem)_minmax(0,1fr)]">
          <RequirementRail
            projectId={projectId}
            items={items}
            openId={openId}
            tab={tab}
            onTab={setTab}
            recent={review.recent}
          />
          {openId && wide && panel(openId)}
          {!openId && done && (
            <ReviewDone
              projectId={projectId}
              total={items.length}
              approved={approvedIds}
              rejected={items.length - approved}
              canGenerate={canUseAI}
            />
          )}
        </div>
      )}
    </>
  );
}
