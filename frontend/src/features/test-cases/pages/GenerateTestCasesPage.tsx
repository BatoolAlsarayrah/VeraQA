import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { Button, EmptyState, LinkButton, Panel, Skeleton, useToast } from '@/components/ui';
import { useJob } from '@/hooks';
import { counted, errorMessage, paths } from '@/lib';

import { generateTestCases } from '../api';
import { Generated } from '../components/Generated';
import { Generating } from '../components/Generating';

export function GenerateTestCasesPage() {
  const { projectId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { job, pending, missing } = useJob(
    projectId,
    'test-case-generation',
    true,
    params.get('job') ?? undefined,
  );
  const status = job?.status;
  const watched = useRef(false);

  useEffect(() => {
    if (status === 'queued' || status === 'running') watched.current = true;
    if (status !== 'done' || !watched.current || !job?.result) return;
    watched.current = false;
    const drafted = job.result.drafted;
    toast(
      `${counted(drafted, 'test case draft')} ${drafted === 1 ? 'is' : 'are'} ready for review`,
    );
  }, [status, job, toast]);

  async function again() {
    setBusy(true);
    try {
      const jobId = await generateTestCases(projectId);
      void navigate(`${paths.generateTestCases(projectId)}?job=${encodeURIComponent(jobId)}`);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (pending) {
    return (
      <Panel>
        <Skeleton lines={6} />
      </Panel>
    );
  }

  if (!job || missing) {
    return (
      <>
        <PageHeader title="Generate test cases" />
        <Panel>
          <EmptyState
            title="No test case drafting to show"
            action={
              <LinkButton variant="primary" to={paths.scenarios(projectId)}>
                Open test scenarios
              </LinkButton>
            }
          >
            Approve scenarios, then generate test cases from them on Test scenarios.
          </EmptyState>
        </Panel>
      </>
    );
  }

  if (job.status === 'done' && job.result) {
    return <Generated projectId={projectId} result={job.result} />;
  }

  if (job.status === 'failed' || job.status === 'cancelled') {
    const failed = job.status === 'failed';
    return (
      <div aria-live="polite">
        <PageHeader
          title={failed ? 'Test case drafting stopped' : 'Test case drafting cancelled'}
          lede={`${failed ? (job.error?.message ?? 'The AI stopped before it finished.') : ''} Nothing was saved from it.`.trim()}
          actions={
            <>
              <LinkButton to={paths.scenarios(projectId)}>Back to scenarios</LinkButton>
              <Button variant="primary" loading={busy} onClick={() => void again()}>
                Try again
              </Button>
            </>
          }
        />
      </div>
    );
  }

  return <Generating projectId={projectId} job={job} />;
}
