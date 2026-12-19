import { useParams, useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { EmptyState, LinkButton, Panel, Skeleton } from '@/components/ui';
import { counted, paths } from '@/lib';

import { type Analysis, useAnalysisJob } from '../api';
import { JobSteps } from '../components/JobSteps';

function heading(analysis: Analysis) {
  const { files, status, result, error, step, steps } = analysis;
  const subject =
    files.length > 1 ? `${String(files.length)} files` : (files[0] ?? 'your requirements');
  if (status === 'done' && result) {
    const issues = result.ambiguous + result.missingInformation + result.contradictions;
    return {
      title: 'Analysis complete',
      lede: `${counted(result.requirements, 'requirement')}, ${counted(issues, 'issue')} flagged. Every suggestion is a draft until you approve it.`,
    };
  }
  if (status === 'failed') {
    return {
      title: 'Analysis stopped',
      lede: error?.message ?? 'The AI stopped before it finished.',
    };
  }
  if (status === 'cancelled') {
    return { title: 'Analysis cancelled', lede: 'Nothing was added from it.' };
  }
  return {
    title: `Analyzing ${subject}`,
    lede: `Step ${String(step + 1)} of ${String(steps.length)}.`,
  };
}

export function AnalysisPage() {
  const { projectId = '' } = useParams();
  const [params] = useSearchParams();
  const { analysis, pending, missing } = useAnalysisJob(
    projectId,
    true,
    params.get('job') ?? undefined,
  );

  if (pending) {
    return (
      <Panel>
        <Skeleton lines={4} />
      </Panel>
    );
  }

  if (!analysis || missing) {
    return (
      <Panel>
        <EmptyState
          title="No analysis to show"
          action={
            <LinkButton variant="primary" to={paths.addRequirements(projectId)}>
              Add requirements
            </LinkButton>
          }
        >
          Upload the SRS or type the requirements in, and the AI analysis shows up here.
        </EmptyState>
      </Panel>
    );
  }

  const { title, lede } = heading(analysis);
  const done = analysis.status === 'done';
  const ended = analysis.status === 'failed' || analysis.status === 'cancelled';

  return (
    <>
      <div aria-live="polite" aria-atomic="true">
        <PageHeader title={title} lede={lede} />
      </div>
      <Panel>
        <JobSteps
          steps={analysis.steps}
          stoppedAt={analysis.status === 'failed' ? analysis.step : null}
        />
      </Panel>
      {done && (
        <>
          {analysis.result?.duplicates ? (
            <Panel>
              <p role="status" className="text-body-sm text-text-2">
                {counted(analysis.result.duplicates, 'duplicate requirement')} detected. Matching
                submissions were retained as drafts for review instead of being skipped. Compare
                them with the existing requirement before approving.
              </p>
            </Panel>
          ) : null}
          <div className="flex flex-wrap gap-3 max-tablet:flex-col">
            <LinkButton variant="primary" to={paths.requirements(projectId)}>
              Review requirements
            </LinkButton>
            <LinkButton to={paths.addRequirements(projectId)}>
              {analysis.files.length ? 'Add another file' : 'Add more requirements'}
            </LinkButton>
          </div>
        </>
      )}
      {ended && (
        <div className="flex flex-wrap gap-3 max-tablet:flex-col">
          <LinkButton variant="primary" to={paths.addRequirements(projectId)}>
            Try again
          </LinkButton>
        </div>
      )}
    </>
  );
}
