import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { Button, Panel, Segmented, Skeleton } from '@/components/ui';
import { useProject } from '@/hooks';
import { ReportPeriod } from '@/types';

import { reportQuery } from '../api';
import { AiSuggestions } from '../components/AiSuggestions';
import { CoverageTable } from '../components/CoverageTable';
import { CreateReportDialog } from '../components/CreateReportDialog';
import { DefectSummary } from '../components/DefectSummary';
import { RunsChart } from '../components/RunsChart';
import { Summary } from '../components/Summary';
import { Workload } from '../components/Workload';
import { periods } from '../periods';

function Report({ projectId, period }: { projectId: string; period: ReportPeriod }) {
  const report = useQuery(reportQuery(projectId, period));

  if (report.isPending) {
    return (
      <Panel>
        <Skeleton lines={6} />
      </Panel>
    );
  }
  if (report.isError) {
    return (
      <Panel>
        <p className="text-text-2">
          The report couldn’t load. Check your connection, then try again.
        </p>
        <Button className="self-start" onClick={() => void report.refetch()}>
          Try again
        </Button>
      </Panel>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <Summary report={report.data} />
      <div className="grid gap-6 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] desktop:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <RunsChart runs={report.data.runs} />
          <CoverageTable projectId={projectId} rows={report.data.coverage} />
        </div>
        <div className="grid min-w-0 gap-6 tablet:max-desktop:grid-cols-2">
          <DefectSummary report={report.data} projectId={projectId} />
          <AiSuggestions counts={report.data.ai} />
          <Workload rows={report.data.workload} className="tablet:max-desktop:col-span-2" />
        </div>
      </div>
    </div>
  );
}

export function ReportsPage() {
  const { projectId = '' } = useParams();
  const project = useProject();
  const [params, setParams] = useSearchParams();
  const period = ReportPeriod.catch('30d').parse(params.get('period') ?? '30d');
  const [picked, setPicked] = useState(false);
  const report = useQuery(reportQuery(projectId, period));
  const label = periods.find((entry) => entry.value === period)?.label ?? '';

  return (
    <>
      <p role="status" className="sr-only">
        {picked && report.isSuccess ? `Showing the report for ${label.toLowerCase()}` : ''}
      </p>
      <PageHeader
        title="Reports"
        lede={`Where ${project?.projectName ?? 'this project'} stands, ready to share.`}
        actions={
          <>
            <Segmented
              name="period"
              label="Period"
              options={periods}
              value={period}
              onChange={(value) => {
                setPicked(true);
                setParams(value === '30d' ? {} : { period: value }, { replace: true });
              }}
            />
            <CreateReportDialog
              key={`${projectId}:${period}`}
              projectId={projectId}
              project={project?.projectName ?? 'Project'}
              period={period}
              periodLabel={label}
            />
          </>
        }
      />
      <Report projectId={projectId} period={period} />
    </>
  );
}



