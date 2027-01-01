import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { PriorityBadge, StatusBadge } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { EmptyState, Panel, Skeleton, useToast } from '@/components/ui';
import { useCan, useReview, useSession } from '@/hooks';
import { HttpError, paths } from '@/lib';

import { returnToReview, scenarioQuery, scenariosQuery } from '../api';
import { AlongLine } from '../components/AlongLine';
import { RejectedNote } from '../components/RejectedNote';
import { ScenarioActions } from '../components/ScenarioActions';
import { ScenarioFacts } from '../components/ScenarioFacts';
import { ScenarioForm } from '../components/ScenarioForm';
import { filtersFrom, matches } from '../filters';
import { byRequirement } from '../groups';

export function ScenarioPage() {
  const { projectId = '', scenarioId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const canDecide = useCan('approve');
  const canManage = useCan('manage');
  const { user } = useSession();
  const canEditDrafts = useCan('edit');
  const query = useQuery(scenarioQuery(projectId, scenarioId));
  const list = useQuery(scenariosQuery(projectId));
  const content = useRef<HTMLDivElement>(null);
  // Opened from a filtered list, the scenario carries the list's filters, so the next one after a
  // decision is the next one the list shows.
  const filters = filtersFrom(params);
  const review = useReview({
    items: byRequirement((list.data?.items ?? []).filter((item) => matches(item, filters))).flatMap(
      (group) => group.items,
    ),
    openId: scenarioId,
    noun: 'scenario',
    path: (id) => (id ? paths.scenario(projectId, id) : paths.scenarios(projectId)),
    returnToReview: (id) => returnToReview(projectId, id),
  });
  const scenario = query.data;
  const editing = params.has('edit');
  const back = { to: paths.scenarios(projectId), label: 'Test scenarios' };

  useEffect(() => {
    if (review.focusId !== scenarioId || !scenario) return;
    content.current?.focus();
    review.focused();
  }, [review, scenarioId, scenario]);

  if (!scenario) {
    const missing = query.error instanceof HttpError && query.error.status === 404;
    return (
      <>
        <PageHeader title={scenarioId} back={back} />
        <Panel>
          {query.isPending && <Skeleton lines={6} />}
          {missing && (
            <EmptyState title={`${scenarioId} doesn’t exist`}>
              It may have been removed. Pick another scenario from Test scenarios.
            </EmptyState>
          )}
          {query.isError && !missing && (
            <p className="text-text-2">
              {`${scenarioId} couldn’t load. Check your connection, then try again.`}
            </p>
          )}
        </Panel>
      </>
    );
  }

  const { status, priority } = scenario;
  const canReview = canDecide && (canManage || scenario.assignee?.id === user.id);
  const canEdit = canEditDrafts && (status !== 'approved' || canManage);
  const edit = (on: boolean) => {
    const next = new URLSearchParams(params);
    if (on) next.set('edit', '');
    else next.delete('edit');
    setParams(next, { replace: true });
  };

  return (
    <>
      <p role="status" className="sr-only">
        {review.notice}
      </p>
      <PageHeader
        title={scenario.title}
        back={back}
        eyebrow={
          <>
            <span className="text-id text-primary">{scenario.id}</span>
            <StatusBadge status={status} ai />
            {priority && <PriorityBadge level={priority} />}
          </>
        }
        actions={
          !editing && (
            <ScenarioActions
              projectId={projectId}
              scenario={scenario}
              canDecide={canReview}
              canEdit={canEdit}
              onEdit={() => edit(true)}
              onDecided={review.decided}
            />
          )
        }
      />
      <div className="grid items-start gap-5 desktop:grid-cols-[minmax(0,1fr)_minmax(16rem,22.5rem)]">
        <div ref={content} tabIndex={-1} className="flex min-w-0 flex-col gap-5 outline-none">
          {editing && canEdit ? (
            <ScenarioForm
              projectId={projectId}
              scenario={scenario}
              canPrioritize={canReview}
              toTestData={params.get('edit') === 'test-data'}
              onClose={() => edit(false)}
              onSaved={(saved) => {
                edit(false);
                toast(`${saved.id} saved`);
              }}
            />
          ) : (
            <>
              {status === 'rejected' && (
                <RejectedNote projectId={projectId} scenario={scenario} canDecide={canReview} />
              )}
              <ScenarioFacts projectId={projectId} scenario={scenario} />
            </>
          )}
        </div>
        <AlongLine projectId={projectId} scenario={scenario} />
      </div>
    </>
  );
}
