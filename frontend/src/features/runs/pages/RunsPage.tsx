import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { EmptyState, LinkButton, Panel, Skeleton } from '@/components/ui';
import { useCan } from '@/hooks';
import { currentRun, paths } from '@/lib';

import { runsQuery } from '../api';
import { RunView } from '../components/RunView';
import { total } from '../words';

export function RunsPage() {
  const { projectId = '' } = useParams();
  const canManage = useCan('manage');
  const query = useQuery(runsQuery(projectId));
  const runs = query.data?.items ?? [];
  const current = currentRun(runs, ({ counts }) => total(counts)) ?? runs[0];

  if (current)
    return <RunView key={current.number} projectId={projectId} number={current.number} />;

  return (
    <>
      <PageHeader title="Test runs" />
      <Panel>
        {query.isPending && <Skeleton lines={6} />}
        {query.isError && (
          <p className="text-text-2">
            Test runs couldn’t load. Check your connection, then try again.
          </p>
        )}
        {query.isSuccess && (
          <EmptyState
            title="No test runs yet"
            action={
              canManage && (
                <LinkButton variant="primary" to={paths.newRun(projectId)}>
                  New test run
                </LinkButton>
              )
            }
          >
            {canManage
              ? 'Start a run with approved test cases, then assign who runs them.'
              : 'A QA lead or the project manager starts test runs.'}
          </EmptyState>
        )}
      </Panel>
    </>
  );
}
