import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, useToast } from '@/components/ui';
import { errorMessage } from '@/lib';
import type { ReportPeriod } from '@/types';

import { reportQuery } from '../api';
import { periods } from '../periods';
import { loadReportContext } from '../report-context';

type Props = {
  projectId: string;
  project: string;
  period: ReportPeriod;
  menu?: boolean;
  label?: string;
  onDownloaded?: () => void;
};

export function DownloadPdf({
  projectId,
  project,
  period,
  menu = false,
  label = 'Download PDF',
  onDownloaded,
}: Props) {
  const client = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');

  async function save() {
    setBusy(true);
    setDone('');
    try {
      const loadedContext = loadReportContext(projectId, period);
      const context = {
        ...loadedContext,
        period: loadedContext.period || periods.find((entry) => entry.value === period)?.label || '',
      };
      if (![context.reportDate, context.release, context.environment, context.period, context.preparedBy].every((value) => value.trim())) {
        toast('Open Create report and fill in the report date, release, environment, period, and prepared by fields first.');
        return;
      }
      const [report, { savePdf }] = await Promise.all([
        client.fetchQuery(reportQuery(projectId, period)),
        import('../pdf/save'),
      ]);
      await savePdf(`${projectId}-report.pdf`, {
        report,
        project,
        context,
      });
      setDone('Report PDF downloaded');
      onDownloaded?.();
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span role="status" className="sr-only">
        {done}
      </span>
      <Button
        loading={busy}
        variant={menu ? 'ghost' : undefined}
        size={menu ? 'sm' : undefined}
        className={menu ? 'w-full justify-start' : undefined}
        onClick={() => void save()}
      >
        {label}
      </Button>
    </>
  );
}
