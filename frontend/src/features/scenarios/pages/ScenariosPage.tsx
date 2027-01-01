import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { AllDecided, ApproveAll, ListFilters } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { Button, EmptyState, LinkButton, Panel, Skeleton, useToast } from '@/components/ui';
import { GenerateTestCases } from '@/features/test-cases';
import { useCan, useReview, useSession } from '@/hooks';
import { counted, paths } from '@/lib';

import { approveAll, markApproved, refresh, returnToReview, scenariosQuery } from '../api';
import { CreateScenarioDialog } from '../components/CreateScenarioDialog';
import { ScenarioList } from '../components/ScenarioList';
import { type Filters, filtersFrom, matches } from '../filters';
import { byRequirement } from '../groups';

const STATUSES = [
  { value: 'pending-review', label: 'Pending review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const LEDE = {
  decide:
    'AI drafts from your approved requirements. Only approved scenarios move on to test cases. Sorted by priority within each requirement.',
  review:
    'Review and approve scenarios assigned to you. Approved scenarios move on to test cases. Sorted by priority within each requirement.',
  wait: 'AI drafts waiting for a project member with approval access. Sorted by priority within each requirement.',
};

export function ScenariosPage() {
  const { projectId = '' } = useParams();
  const canDecide = useCan('approve');
  const canManage = useCan('manage');
  const canUseAI = useCan('ai');
  const canApproveAll = useCan('approve-all');
  const canEdit = useCan('edit');
  const { user } = useSession();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [params, setParams] = useSearchParams();
  const list = useQuery(scenariosQuery(projectId));
  const filters = filtersFrom(params);
  const filtered = Boolean(filters.q || filters.status || filters.requirement);

  const items = list.data?.items ?? [];
  const pending = items.filter((item) => item.status === 'pending-review');
  const pendingForMe = pending.filter((item) => canManage || item.assignee?.id === user.id);
  const approved = items.filter((item) => item.status === 'approved').length;
  const ready = items.filter(
    (item) => item.status === 'approved' && item.testCases.length === 0,
  ).length;
  const groups = byRequirement(items.filter((item) => matches(item, filters)));
  const shown = groups.flatMap((group) => group.items);
  const requirements = byRequirement(items).map((group) => group.requirement);
  const done = canDecide && list.isSuccess && items.length > 0 && pending.length === 0;
  const review = useReview({
    items: shown,
    openId: null,
    noun: 'scenario',
    returnToReview: (id) => returnToReview(projectId, id),
    approveAll: () => approveAll(projectId),
    markApproved: (id) => markApproved(projectId, id),
    refresh: () => refresh(projectId),
  });

  function change(next: Partial<Filters>) {
    const merged = { ...filters, ...next };
    setParams(Object.fromEntries(Object.entries(merged).filter(([, value]) => value)), {
      replace: true,
    });
  }

  return (
    <>
      <p role="status" className="sr-only">
        {review.notice}
      </p>
      <PageHeader
        title="Test scenarios"
        lede={
          items.length > 0
            ? canUseAI
              ? LEDE.decide
              : canDecide
                ? LEDE.review
                : LEDE.wait
            : undefined
        }
        actions={
          (canDecide || canEdit) && (
            <>
              {canEdit && <Button onClick={() => setAdding(true)}>Add scenario</Button>}
              {canDecide && (
                <>
                  {canApproveAll && (
                    <ApproveAll
                      label="Approve all pending"
                      count={pendingForMe.length}
                      noun="scenario"
                      details="Approved scenarios move on to test cases."
                      onConfirm={review.approveReady}
                    />
                  )}
                  {canUseAI && !done && (
                    <GenerateTestCases projectId={projectId} ready={ready} />
                  )}
                </>
              )}
            </>
          )
        }
      />
      <CreateScenarioDialog projectId={projectId} open={adding} onClose={() => setAdding(false)} onSaved={() => { void refresh(projectId); toast('Scenario added to review'); }} />
      {list.isPending && (
        <Panel>
          <Skeleton lines={6} />
        </Panel>
      )}
      {list.isError && (
        <Panel>
          <p className="text-text-2">
            Scenarios couldn’t load. Check your connection, then try again.
          </p>
        </Panel>
      )}
      {list.isSuccess && items.length === 0 && (
        <Panel>
          <EmptyState
            title="No test scenarios yet"
            action={
              <LinkButton variant="primary" to={paths.requirements(projectId)}>
                Open requirements
              </LinkButton>
            }
          >
            {canUseAI
              ? 'Approve requirements, then generate scenarios from them.'
              : canDecide
                ? 'Scenarios show up here after a QA lead or project manager generates them from approved requirements.'
                : 'Scenarios show up here once they’re generated from approved requirements.'}
          </EmptyState>
        </Panel>
      )}
      {items.length > 0 && (
        <div className="flex flex-col gap-4">
          {done && (
            <AllDecided
              slim
              title={`All ${counted(items.length, 'scenario')} are decided`}
              action={
                canUseAI ? (
                  <GenerateTestCases projectId={projectId} ready={ready} variant="primary" />
                ) : undefined
              }
            >
              {`${String(approved)} approved, ${items.length - approved ? `${String(items.length - approved)} rejected` : 'none rejected'}.${approved ? ' The approved ones are ready for test cases.' : ''}`}
            </AllDecided>
          )}
          <ListFilters
            noun="scenario"
            search={filters.q}
            shown={shown.length}
            onSearch={(q) => change({ q })}
            onPick={(name, value) => change({ [name]: value })}
            filters={[
              {
                name: 'status',
                label: 'Status',
                any: 'Any status',
                value: filters.status,
                options: STATUSES,
              },
              {
                name: 'requirement',
                label: 'Requirement',
                any: 'All requirements',
                value: filters.requirement,
                options: requirements.map(({ id, title }) => ({
                  value: id,
                  label: `${id} ${title}`,
                })),
                wide: true,
              },
            ]}
          />
          {groups.length > 0 ? (
            <ScenarioList
              projectId={projectId}
              groups={groups}
              canDecide={canDecide}
              canManage={canManage}
              canEdit={canEdit}
              recent={review.recent}
              focusId={review.focusId}
              onFocused={review.focused}
              onDecided={review.decided}
            />
          ) : (
            <Panel>
              <EmptyState
                title="No scenarios match"
                action={
                  filtered && (
                    <Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button>
                  )
                }
              >
                Try another search, status or requirement.
              </EmptyState>
            </Panel>
          )}
        </div>
      )}
    </>
  );
}
