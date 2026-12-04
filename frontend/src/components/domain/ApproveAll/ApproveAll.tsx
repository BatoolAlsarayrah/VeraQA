import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { counted, errorMessage } from '@/lib';

type Props = {
  label: string;
  count: number;
  noun: string;
  details: string;
  onConfirm: () => Promise<void>;
};

export function ApproveAll({ label, count, noun, details, onConfirm }: Props) {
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

  if (count === 0) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>{label}</Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Approve ${counted(count, noun)}?`}
        confirmLabel={`Approve ${String(count)}`}
        onConfirm={() => void confirm()}
        loading={busy}
      >
        {details}
      </ConfirmDialog>
    </>
  );
}
