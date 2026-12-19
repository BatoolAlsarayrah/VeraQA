import { useState } from 'react';

import { Button, useToast } from '@/components/ui';
import { download, errorMessage } from '@/lib';

export function DownloadCsv({ projectId }: { projectId: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await download(
        `/projects/${encodeURIComponent(projectId)}/reports/export.csv`,
        `${projectId}-coverage.csv`,
      );
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button loading={busy} onClick={() => void save()}>
      Download CSV
    </Button>
  );
}
