import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { Button, Dialog, useToast } from '@/components/ui';
import { errorMessage } from '@/lib';
import type { ReportPeriod } from '@/types';

import { reportQuery } from '../api';
import { loadReportContext, type ReportContext } from '../report-context';
import { ReportContextForm } from './ReportContextForm';

type Props = { projectId: string; project: string; period: ReportPeriod; periodLabel: string };

export function CreateReportDialog({ projectId, project, period, periodLabel }: Props) {
  const toast = useToast();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<ReportContext>(() => ({
    ...loadReportContext(projectId, period),
    period: loadReportContext(projectId, period).period || periodLabel,
  }));
  const [busy, setBusy] = useState(false);

  const updateContext = useCallback((next: ReportContext) => setContext(next), []);

  async function downloadPdf() {
    if (![context.reportDate, context.release, context.environment, context.period, context.preparedBy].every((value) => value.trim())) {
      toast('Fill in the report date, release, environment, testing period, and prepared by before downloading.');
      return;
    }

    setBusy(true);
    try {
      const [report, { savePdf }] = await Promise.all([
        client.fetchQuery(reportQuery(projectId, period)),
        import('../pdf/save'),
      ]);
      await savePdf(`${projectId}-test-summary-report.pdf`, {
        report,
        project,
        context,
      });
      setOpen(false);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Create report
      </Button>
      <Dialog
        open={open}
        onClose={() => !busy && setOpen(false)}
        title="Create test summary report"
        size="wide"
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => void downloadPdf()} loading={busy} disabled={busy}>
              Download PDF
            </Button>
          </>
        }
      >
        <p className="mb-4 text-body-sm text-text-2">
          Execution and defect totals come from VeraQA. Edit the report details below before exporting.
        </p>
        <ReportContextForm
          projectId={projectId}
          period={period}
          periodLabel={periodLabel}
          onContextChange={updateContext}
        />
      </Dialog>
    </>
  );
}
