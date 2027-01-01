import { Button, Popover } from '@/components/ui';
import type { ReportPeriod } from '@/types';

import { DownloadCsv } from './DownloadCsv';
import { DownloadPdf } from './DownloadPdf';

type Props = { projectId: string; project: string; period: ReportPeriod };

export function ReportExport({ projectId, project, period }: Props) {
  return (
    <Popover
      label="Export report"
      align="end"
      className="w-48 p-1.5"
      trigger={(trigger) => <Button {...trigger} variant="primary">Export</Button>}
    >
      <div className="flex flex-col">
        <DownloadCsv projectId={projectId} menu />
        <DownloadPdf projectId={projectId} project={project} period={period} menu />
      </div>
    </Popover>
  );
}
