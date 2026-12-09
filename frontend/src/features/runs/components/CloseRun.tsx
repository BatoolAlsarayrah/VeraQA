import { useState } from 'react';

import { Button, ConfirmDialog, FormError, useToast } from '@/components/ui';
import { counted, errorMessage } from '@/lib';
import type { Run } from '@/types';

import { closeRun } from '../api';
import { runName } from '../words';

type Props = {
  projectId: string;
  run: Run;
  onClosed: () => void;
};

export function CloseRun({ projectId, run, onClosed }: Props) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = runName(run);
  const left = run.counts.notRun;

  async function close() {
    setBusy(true);
    setError(null);
    try {
      await closeRun(projectId, run.number);
      onClosed();
      setOpen(false);
      toast(`${name} closed`);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Close run</Button>
      <ConfirmDialog
        open={open}
        onClose={() => {
          setOpen(false);
          setError(null);
        }}
        title={`Close ${name}?`}
        confirmLabel="Close run"
        loading={busy}
        onConfirm={() => void close()}
      >
        <div className="flex flex-col gap-3">
          <FormError message={error} />
          <p>
            {left
              ? `${counted(left, 'test')} ${left === 1 ? 'is' : 'are'} still not run and will stay that way. Once it’s closed, nobody can record results in it.`
              : 'Every test has a result. Once it’s closed, nobody can record results in it.'}
          </p>
        </div>
      </ConfirmDialog>
    </>
  );
}
