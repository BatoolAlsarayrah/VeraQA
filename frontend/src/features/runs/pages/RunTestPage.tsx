import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { statuses } from '@/components/domain';
import { PageHeader, usePhoneDetail } from '@/components/layout';
import { EmptyState, Panel, Skeleton, useToast } from '@/components/ui';
import { useMediaQuery, useSession } from '@/hooks';
import { HttpError, listPath, paths } from '@/lib';
import type { RunTest } from '@/types';

import { runQuery, runTestQuery } from '../api';
import { saved as savedState, useArrived } from '../arrived';
import { Done } from '../components/Done';
import { TestForm } from '../components/TestForm';
import { nextTest } from '../next';
import { runName } from '../words';

export function RunTestPage() {
  const { projectId = '', runId = '', testCaseId = '' } = useParams();
  const number = Number(runId);
  const { user } = useSession();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [done, setDone] = useState<string | null>(null);
  const query = useQuery(runTestQuery(projectId, number, testCaseId));
  const run = useQuery(runQuery(projectId, number));
  const test = query.data;
  const wide = useMediaQuery('(min-width: 901px)');
  usePhoneDetail(!wide);
  const arrived = useArrived();
  const back = { to: paths.run(projectId, runId), label: `Run ${runId}` };

  async function saved(result: RunTest, later: boolean) {
    const said = `${testCaseId} ${statuses[result.result].label.toLowerCase()}`;
    if (later) {
      toast(said);
      await navigate(listPath(back.to), savedState);
      return;
    }
    const fresh = await queryClient.fetchQuery(runQuery(projectId, number));
    const next = nextTest(fresh.entries, user.id, testCaseId);
    if (next) {
      toast(`${said}. Next: ${next}`);
      await navigate(paths.runTest(projectId, runId, next), savedState);
    } else {
      toast(said);
      setDone(`${runId}/${testCaseId}`);
    }
  }

  if (!test) {
    const missing = query.error instanceof HttpError && query.error.status === 404;
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title={testCaseId} back={back} focusKey={arrived} />
        <Panel>
          {query.isPending && <Skeleton lines={8} />}
          {missing && (
            <EmptyState title={`${testCaseId} isn’t in Run ${runId}`}>
              Open the run to see which test cases it has.
            </EmptyState>
          )}
          {query.isError && !missing && (
            <p className="text-text-2">{`${testCaseId} couldn’t load. Check your connection, then try again.`}</p>
          )}
        </Panel>
      </div>
    );
  }

  const entries = run.data?.entries ?? [];
  const index = entries.findIndex((entry) => entry.testCase.id === testCaseId);
  const place = index >= 0 ? ` Case ${String(index + 1)} of ${String(entries.length)}.` : '';
  const assignee =
    test.assignee && test.assignee.id !== user.id ? ` Assigned to ${test.assignee.name}.` : '';

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={
          <>
            <span className="font-mono">{test.testCase.id}</span> {test.testCase.title}
          </>
        }
        lede={`${runName(test.run)}.${place}${assignee}`}
        back={back}
        focusKey={arrived}
      />
      {done === `${runId}/${testCaseId}` && run.data ? (
        <Done projectId={projectId} run={run.data} />
      ) : (
        <TestForm
          key={`${String(number)}-${testCaseId}`}
          projectId={projectId}
          test={test}
          active={run.data ? run.data.status === 'active' : true}
          onSaved={saved}
        />
      )}
    </div>
  );
}
