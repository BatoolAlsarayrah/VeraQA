import { useState } from 'react';

import { Button, useToast } from '@/components/ui';
import { download, errorMessage } from '@/lib';

export function DownloadCsv({ projectId, menu = false }: { projectId: string; menu?: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');

  async function save() {
    setBusy(true);
    setDone('');
    try {
      await download(
        `/projects/${encodeURIComponent(projectId)}/reports/export.csv`,
        `${projectId}-coverage.csv`,
      );
      setDone('Coverage CSV downloaded');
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
        Download CSV
      </Button>
    </>
  );
}
