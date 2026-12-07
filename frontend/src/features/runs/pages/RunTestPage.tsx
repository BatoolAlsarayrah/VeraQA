import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { EmptyState, Panel, Skeleton } from '@/components/ui';
import { useSession } from '@/hooks';
import { HttpError, paths } from '@/lib';

import { runQuery, runTestQuery } from '../api';
import { TestForm } from '../components/TestForm';
import { runName } from '../words';

export function RunTestPage() {
  const { projectId = '', runId = '', testCaseId = '' } = useParams();
  const number = Number(runId);
  const { user } = useSession();
  const query = useQuery(runTestQuery(projectId, number, testCaseId));
  const run = useQuery(runQuery(projectId, number));
  const test = query.data;
  const back = { to: paths.run(projectId, runId), label: `Run ${runId}` };

  if (!test) {
    const missing = query.error instanceof HttpError && query.error.status === 404;
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title={testCaseId} back={back} />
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
      />
      <TestForm
        key={`${String(number)}-${testCaseId}`}
        projectId={projectId}
        test={test}
        active={run.data ? run.data.status === 'active' : true}
      />
    </div>
  );
}
