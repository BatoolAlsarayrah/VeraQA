import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { AllDecided, ApproveAll, ListFilters, statuses } from '@/components/domain';
import { PageHeader, usePhoneDetail } from '@/components/layout';
import { Button, EmptyState, LinkButton, Panel, Skeleton, useToast } from '@/components/ui';
import { useCan, useMediaQuery, useReview, useSession } from '@/hooks';
import { counted, paths } from '@/lib';
import type { TestCaseSummary } from '@/types';

import { approveAll, markApproved, refresh, returnToReview, testCasesQuery } from '../api';
import { AddAll } from '../components/AddAll';
import { CaseList } from '../components/CaseList';
import { CreateTestCaseDialog } from '../components/CreateTestCaseDialog';
import { TestCasePanel } from '../components/TestCasePanel';
import { byScenario } from '../groups';

type Filters = { q: string; status: string; result: string; scenario: string };

const option = (value: keyof typeof statuses) => ({ value, label: statuses[value].label });
const STATUSES = [option('pending-review'), option('approved'), option('rejected')];
const RESULTS = [option('passed'), option('failed'), option('blocked'), option('not-run')];

function lede(items: TestCaseSummary[]) {
  const count = (status: TestCaseSummary['status']) =>
    items.filter((item) => item.status === status).length;
  const parts = [
    [count('approved'), 'approved'],
    [count('pending-review'), 'pending review'],
    [count('rejected'), 'rejected'],
  ] as const;
  const split = parts
    .filter(([n]) => n > 0)
    .map(([n, label]) => `${String(n)} ${label}`)
    .join(', ');
  return `${split}. Approved test cases are ready to run.`;
}

function matches(item: TestCaseSummary, { q, status, result, scenario }: Filters) {
  const text = q.trim().toLowerCase();
  return (
    (!status || item.status === status) &&
    (!result || (item.status === 'approved' && item.lastResult === result)) &&
    (!scenario || item.scenario.id === scenario) &&
    (!text || `${item.id} ${item.title}`.toLowerCase().includes(text))
  );
}

export function TestCasesPage() {
  const { projectId = '', testCaseId } = useParams();
  const canDecide = useCan('approve');
  const canManage = useCan('manage');
  const canUseAI = useCan('ai');
  const canApproveAll = useCan('approve-all');
  const canEdit = useCan('edit');
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const { user } = useSession();
  const wide = useMediaQuery('(min-width: 901px)');
  const [params, setParams] = useSearchParams();
  const list = useQuery(testCasesQuery(projectId));
  usePhoneDetail(!wide && Boolean(testCaseId));

  const filters: Filters = {
    q: params.get('q') ?? '',
    status: params.get('status') ?? '',
    result: params.get('result') ?? '',
    scenario: params.get('scenario') ?? '',
  };
  const items = list.data?.items ?? [];
  const pending = items.filter((item) => item.status === 'pending-review');
  const pendingForMe = pending.filter((item) => canManage || item.assignee?.id === user.id);
  const approved = items.filter((item) => item.status === 'approved').length;
  const groups = byScenario(items.filter((item) => matches(item, filters)));
  const shown = groups.flatMap((group) => group.items);
  const done = list.isSuccess && items.length > 0 && pending.length === 0;
  const fallback =
    shown.find((item) => item.status === 'pending-review' && item.assignee?.id === user.id) ??
    shown.find((item) => item.status === 'pending-review') ??
    (done ? null : shown[0]);
  const openId = testCaseId ?? (wide ? (fallback?.id ?? null) : null);
  const review = useReview({
    items: shown,
    openId,
    noun: 'test case',
    path: (id) => (id ? paths.testCase(projectId, id) : paths.testCases(projectId)),
    returnToReview: (id) => returnToReview(projectId, id),
    approveAll: () => approveAll(projectId),
    markApproved: (id) => markApproved(projectId, id),
    refresh: () => refresh(projectId),
  });

  function change(next: Partial<Filters>) {
    const merged = new URLSearchParams(params);
    for (const [name, value] of Object.entries({ ...filters, ...next })) {
      if (value) merged.set(name, value);
      else merged.delete(name);
    }
    setParams(merged, { replace: true });
  }

  const panel = (id: string) => (
    <TestCasePanel
      projectId={projectId}
      id={id}
      meId={user.id}
      canDecide={canDecide}
      canManage={canManage}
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

  if (testCaseId && !wide) {
    return (
      <>
        {notice}
        {panel(testCaseId)}
      </>
    );
  }

  return (
    <>
      {notice}
      <PageHeader
        title="Test cases"
        lede={items.length > 0 ? lede(items) : undefined}
        actions={
          (canEdit || canApproveAll) && <div className="flex gap-2">
          {canEdit && <Button onClick={() => setAdding(true)}>Add test case</Button>}
          {canApproveAll && (
            <ApproveAll
              label="Approve all pending"
              count={pendingForMe.length}
              noun="test case"
              details="Approved test cases can be added to a run."
              onConfirm={review.approveReady}
            />
          )}
          </div>
        }
      />
      <CreateTestCaseDialog projectId={projectId} open={adding} onClose={() => setAdding(false)} onSaved={() => { void refresh(projectId); toast('Test case added to review'); }} />
      {list.isPending && (
        <Panel>
          <Skeleton lines={6} />
        </Panel>
      )}
      {list.isError && (
        <Panel>
          <p className="text-text-2">
            Test cases couldn’t load. Check your connection, then try again.
          </p>
        </Panel>
      )}
      {list.isSuccess && items.length === 0 && (
        <Panel>
          <EmptyState
            title="No test cases yet"
            action={
              <LinkButton variant="primary" to={paths.scenarios(projectId)}>
                Open test scenarios
              </LinkButton>
            }
          >
            {canUseAI
              ? 'Approve scenarios, then generate test cases from them.'
              : canDecide
                ? 'Test cases show up here after a QA lead or project manager generates them from approved scenarios.'
                : 'Test cases show up here once they’re generated from approved scenarios.'}
          </EmptyState>
        </Panel>
      )}
      {items.length > 0 && (
        <div className="flex flex-col gap-4">
          <ListFilters
            noun="test case"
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
                name: 'result',
                label: 'Last result',
                any: 'Any result',
                value: filters.result,
                options: RESULTS,
              },
              {
                name: 'scenario',
                label: 'Scenario',
                any: 'All scenarios',
                value: filters.scenario,
                options: byScenario(items).map(({ scenario }) => ({
                  value: scenario.id,
                  label: `${scenario.id} ${scenario.title}`,
                })),
                wide: true,
              },
            ]}
          />
          <div className="grid items-start gap-5 tablet:grid-cols-[minmax(17rem,28rem)_minmax(0,1fr)]">
            {groups.length > 0 ? (
              <CaseList
                projectId={projectId}
                groups={groups}
                openId={openId}
                recent={review.recent}
              />
            ) : (
              <Panel>
                <EmptyState
                  title="No test cases match"
                  action={
                    <Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button>
                  }
                >
                  Try another search, status, result or scenario.
                </EmptyState>
              </Panel>
            )}
            {openId && wide && panel(openId)}
            {!openId && wide && done && (
              <AllDecided
                title={`All ${counted(items.length, 'test case')} are decided`}
                className="min-h-80 tablet:min-h-160"
                action={<AddAll projectId={projectId} items={items} />}
              >
                {`${String(approved)} approved, ${items.length - approved ? `${String(items.length - approved)} rejected` : 'none rejected'}. The approved ones are ready to run.`}
              </AllDecided>
            )}
          </div>
        </div>
      )}
    </>
  );
}
