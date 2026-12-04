import { useQuery } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router';

import { AllDecided, ApproveAll, ListFilters } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { Button, EmptyState, LinkButton, Panel, Skeleton } from '@/components/ui';
import { GenerateTestCases } from '@/features/test-cases';
import { useCan, useReview } from '@/hooks';
import { counted, paths } from '@/lib';
import type { ScenarioSummary } from '@/types';

import { approveAll, markApproved, refresh, returnToReview, scenariosQuery } from '../api';
import { ScenarioList } from '../components/ScenarioList';
import { byRequirement } from '../groups';

type Filters = { q: string; status: string; requirement: string };

const STATUSES = [
  { value: 'pending-review', label: 'Pending review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const LEDE = {
  decide:
    'AI drafts from your approved requirements. Only approved scenarios move on to test cases. Sorted by priority within each requirement.',
  wait: 'AI drafts waiting for a QA lead or the project manager to approve. Sorted by priority within each requirement.',
};

function matches(item: ScenarioSummary, { q, status, requirement }: Filters) {
  const text = q.trim().toLowerCase();
  return (
    (!status || item.status === status) &&
    (!requirement || item.requirement.id === requirement) &&
    (!text || `${item.id} ${item.title}`.toLowerCase().includes(text))
  );
}

export function ScenariosPage() {
  const { projectId = '' } = useParams();
  const canDecide = useCan('approve');
  const canEdit = useCan('edit');
  const [params, setParams] = useSearchParams();
  const list = useQuery(scenariosQuery(projectId));
  const filters: Filters = {
    q: params.get('q') ?? '',
    status: params.get('status') ?? '',
    requirement: params.get('requirement') ?? '',
  };
  const filtered = Boolean(filters.q || filters.status || filters.requirement);

  const items = list.data?.items ?? [];
  const pending = items.filter((item) => item.status === 'pending-review');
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
        lede={items.length > 0 ? (canDecide ? LEDE.decide : LEDE.wait) : undefined}
        actions={
          canDecide && (
            <>
              <ApproveAll
                label="Approve all pending"
                count={pending.length}
                noun="scenario"
                details="Approved scenarios move on to test cases."
                onConfirm={review.approveReady}
              />
              {!done && <GenerateTestCases projectId={projectId} ready={ready} />}
            </>
          )
        }
      />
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
            {canDecide
              ? 'Approve requirements, then generate scenarios from them.'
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
              action={<GenerateTestCases projectId={projectId} ready={ready} variant="primary" />}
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
