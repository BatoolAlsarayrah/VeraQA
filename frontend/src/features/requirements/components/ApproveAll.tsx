import { useState } from 'react';

import { Button, ConfirmDialog, useToast } from '@/components/ui';
import { counted, errorMessage } from '@/lib';

type Props = {
  ready: number;
  pending: number;
  onConfirm: () => Promise<void>;
};

function details(ready: number, others: number) {
  const first = ready === 1 ? 'It has no open AI findings.' : 'These have no open AI findings.';
  if (others === 0) return first;
  return `${first} ${others === 1 ? 'The other one stays' : `The other ${String(others)} stay`} pending review.`;
}

export function ApproveAll({ ready, pending, onConfirm }: Props) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch (error) {
      setOpen(false);
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (ready === 0) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>Approve all without findings</Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Approve ${counted(ready, 'requirement')}?`}
        confirmLabel={`Approve ${String(ready)}`}
        onConfirm={() => void confirm()}
        loading={busy}
      >
        {details(ready, pending - ready)}
      </ConfirmDialog>
    </>
  );
}
