import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { Button, EmptyState, Panel, Skeleton } from '@/components/ui';
import { membersQuery } from '@/features/members';
import { useCan, useSession } from '@/hooks';
import { HttpError } from '@/lib';

import { runQuery, runsQuery } from '../api';
import { isShow, matches } from '../filters';
import { RunFilters } from './RunFilters';
import { RunHead } from './RunHead';
import { RunProgress } from './RunProgress';
import { RunTable } from './RunTable';

type Props = {
  projectId: string;
  number: number;
};

export function RunView({ projectId, number }: Props) {
  const canTest = useCan('test');
  const canManage = useCan('manage');
  const { user } = useSession();
  const [params, setParams] = useSearchParams();
  const query = useQuery(runQuery(projectId, number));
  const runs = useQuery(runsQuery(projectId));
  const members = useQuery({ ...membersQuery(projectId), enabled: canManage });
  const run = query.data;
  const raw = params.get('result');
  const show = isShow(raw) ? raw : '';
  // Someone who only runs tests starts on their own tests; Everyone then needs its own value in the URL.
  const own = !canManage && Boolean(run?.entries.some((entry) => entry.assignee?.id === user.id));
  const fallback = own ? user.id : '';
  const picked = params.get('who');
  const who = picked === null ? fallback : picked === 'everyone' ? '' : picked;

  const pending = useRef<URLSearchParams | null>(null);

  useEffect(() => {
    pending.current = null;
  }, [params]);

  function pick(name: 'result' | 'who', value: string) {
    const next = new URLSearchParams(pending.current ?? params);
    const fallen = name === 'who' ? (value === 'everyone' ? '' : value) === fallback : !value;
    if (fallen) next.delete(name);
    else next.set(name, value);
    pending.current = next;
    setParams(next, { replace: true });
  }

  if (!run) {
    const missing = query.error instanceof HttpError && query.error.status === 404;
    const label = `Run ${String(number)}`;
    return (
      <>
        <PageHeader title={label} />
        <Panel>
          {query.isPending && <Skeleton lines={6} />}
          {missing && (
            <EmptyState title={`${label} doesn’t exist`}>
              Pick another run from Test runs.
            </EmptyState>
          )}
          {query.isError && !missing && (
            <p className="text-text-2">{`${label} couldn’t load. Check your connection, then try again.`}</p>
          )}
        </Panel>
      </>
    );
  }

  const shown = run.entries.filter((entry) => matches(entry, show, who));
  const active = run.status === 'active';
  const people =
    canManage && active && members.data
      ? members.data
          .filter((member) => member.capabilities.includes('test'))
          .map(({ id, name }) => ({ id, name }))
      : undefined;

  return (
    <div className="flex flex-col gap-5">
      <RunHead projectId={projectId} run={run} runs={runs.data?.items ?? [run]} />
      <RunProgress counts={run.counts} />
      <div className="flex flex-col gap-4">
        <RunFilters
          entries={run.entries}
          show={show}
          who={who}
          meId={user.id}
          onShow={(value) => pick('result', value)}
          onWho={(value) => pick('who', value)}
        />
        {shown.length > 0 ? (
          <RunTable
            projectId={projectId}
            run={run.number}
            entries={shown}
            active={active}
            canTest={canTest}
            people={people}
          />
        ) : (
          <Panel>
            <EmptyState
              title={
                run.entries.length
                  ? 'No test cases match these filters'
                  : 'No test cases in this run'
              }
              action={
                run.entries.length > 0 && (
                  <Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button>
                )
              }
            >
              {run.entries.length
                ? 'Try another result or person.'
                : 'Add approved test cases to it from Test cases.'}
            </EmptyState>
          </Panel>
        )}
      </div>
    </div>
  );
}
