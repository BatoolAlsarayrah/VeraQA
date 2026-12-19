import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, useToast } from '@/components/ui';
import { errorMessage } from '@/lib';
import type { ReportPeriod } from '@/types';

import { reportQuery } from '../api';
import { periods } from '../periods';

type Props = { projectId: string; project: string; period: ReportPeriod };

const made = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short' });

export function DownloadPdf({ projectId, project, period }: Props) {
  const client = useQueryClient();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const [report, { savePdf }] = await Promise.all([
        client.fetchQuery(reportQuery(projectId, period)),
        import('../pdf/save'),
      ]);
      await savePdf(`${projectId}-report.pdf`, {
        report,
        project,
        period: periods.find((entry) => entry.value === period)?.label ?? '',
        made: made.format(new Date()),
      });
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button loading={busy} onClick={() => void save()}>
      Download PDF
    </Button>
  );
}
