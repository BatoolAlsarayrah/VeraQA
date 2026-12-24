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
  const [done, setDone] = useState('');

  async function save() {
    setBusy(true);
    setDone('');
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
      setDone('Report PDF downloaded');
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
      <Button loading={busy} onClick={() => void save()}>
        Download PDF
      </Button>
    </>
  );
}
