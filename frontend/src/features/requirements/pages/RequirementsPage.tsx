import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router';

import { PageHeader, usePhoneDetail } from '@/components/layout';
import { EmptyState, LinkButton, Panel, Skeleton, Tick } from '@/components/ui';
import { useCan, useMediaQuery, useSession } from '@/hooks';
import { counted, paths } from '@/lib';
import type { RequirementSummary } from '@/types';

import { requirementsQuery } from '../api';
import { AllDecided } from '../components/AllDecided';
import { ApproveAll } from '../components/ApproveAll';
import { RequirementPanel } from '../components/RequirementPanel';
import { type RailTab, RequirementRail } from '../components/RequirementRail';
import { useReview } from '../useReview';

function lede(items: RequirementSummary[]) {
  const open = items
    .filter((item) => item.status === 'pending-review')
    .reduce((sum, item) => sum + item.openFindings, 0);
  const findings = open
    ? `${counted(open, 'AI finding')} still open.`
    : 'No AI findings left open.';
  return `${counted(items.length, 'requirement')}. ${findings}`;
}

export function RequirementsPage() {
  const { projectId = '', requirementId } = useParams();
  const canUpload = useCan('upload');
  const canDecide = useCan('approve');
  const { user } = useSession();
  const wide = useMediaQuery('(min-width: 901px)');
  const list = useQuery(requirementsQuery(projectId));
  const [tab, setTab] = useState<RailTab>('pending');
  usePhoneDetail(!wide && Boolean(requirementId));

  const items = list.data?.items ?? [];
  const pending = items.filter((item) => item.status === 'pending-review');
  const ready = pending.filter((item) => item.openFindings === 0).length;
  const approved = items.filter((item) => item.status === 'approved').length;
  const done = list.isSuccess && items.length > 0 && pending.length === 0;
  const openId = requirementId ?? (wide ? (pending[0]?.id ?? null) : null);
  const review = useReview(projectId, items, openId);

  const actions = (
    <>
      {canDecide && (
        <ApproveAll ready={ready} pending={pending.length} onConfirm={review.approveReady} />
      )}
      {canUpload && <LinkButton to={paths.addRequirements(projectId)}>Add requirements</LinkButton>}
      {canDecide && approved > 0 && (
        <LinkButton variant="ai" to={paths.generateScenarios(projectId)}>
          <span>
            Generate scenarios from <Tick value={approved} /> approved
          </span>
        </LinkButton>
      )}
    </>
  );

  const panel = (id: string) => (
    <RequirementPanel
      projectId={projectId}
      id={id}
      meId={user.id}
      canDecide={canDecide}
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
            <AllDecided
              projectId={projectId}
              total={items.length}
              approved={approved}
              rejected={items.length - approved}
              canGenerate={canDecide}
            />
          )}
        </div>
      )}
    </>
  );
}
