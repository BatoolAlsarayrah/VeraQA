import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { EmptyState, LinkButton, Panel, Skeleton } from '@/components/ui';
import { membersQuery } from '@/features/members';
import { settingsQuery } from '@/features/settings';
import { testCasesQuery } from '@/features/test-cases';
import { paths } from '@/lib';

import { RunForm } from '../components/RunForm';

export function NewRunPage() {
  const { projectId = '' } = useParams();
  const cases = useQuery(testCasesQuery(projectId));
  const members = useQuery(membersQuery(projectId));
  const settings = useQuery(settingsQuery(projectId));
  const failed = cases.isError || members.isError || settings.isError;
  const approved = cases.data?.items.filter((item) => item.status === 'approved') ?? [];
  const people =
    members.data
      ?.filter((member) => member.capabilities.includes('test'))
      .map(({ id, name }) => ({ id, name })) ?? [];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="New test run"
        lede="Choose approved test cases, where they run and who runs them."
        back={{ to: paths.runs(projectId), label: 'Test runs' }}
      />
      {failed && (
        <Panel>
          <p className="text-text-2">
            New test run couldn’t load. Check your connection, then try again.
          </p>
        </Panel>
      )}
      {!failed && (!cases.data || !members.data || !settings.data) && (
        <Panel>
          <Skeleton lines={6} />
        </Panel>
      )}
      {cases.data && members.data && settings.data && approved.length === 0 && (
        <Panel>
          <EmptyState
            title="No approved test cases yet"
            action={
              <LinkButton variant="primary" to={paths.testCases(projectId)}>
                Open test cases
              </LinkButton>
            }
          >
            A run needs approved test cases. Approve some, then start the run.
          </EmptyState>
        </Panel>
      )}
      {cases.data && members.data && settings.data && approved.length > 0 && (
        <RunForm
          projectId={projectId}
          cases={approved}
          people={people}
          environments={settings.data.environments}
        />
      )}
    </div>
  );
}
