import { useEffect, useRef, useState } from 'react';

import { RejectDialog } from '@/components/domain';
import { Button, useToast } from '@/components/ui';
import { errorMessage, pause } from '@/lib';
import type { Scenario } from '@/types';

import { approve, reject } from '../api';

type Props = {
  projectId: string;
  id: string;
  focus: boolean;
  onFocused: () => void;
  onDecided: (scenario: Scenario) => void;
};

const CHECK_DRAW = 480;

export function RowDecision({ projectId, id, focus, onFocused, onDecided }: Props) {
  const toast = useToast();
  const ref = useRef<HTMLSpanElement>(null);
  const [busy, setBusy] = useState(false);
  const [approvedNow, setApprovedNow] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    if (!focus) return;
    ref.current?.querySelector<HTMLButtonElement>('[data-approve]')?.focus();
    onFocused();
  }, [focus, onFocused]);

  async function onApprove() {
    setBusy(true);
    try {
      const saved = await approve(projectId, id);
      setApprovedNow(true);
      await pause(CHECK_DRAW);
      onDecided(saved);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
      setApprovedNow(false);
    }
  }

  return (
    <span ref={ref} className="flex gap-2 max-tablet:w-full max-tablet:[&>*]:flex-1">
      <Button size="sm" aria-label={`Reject ${id}`} onClick={() => setRejecting(true)}>
        Reject
      </Button>
      <Button
        data-approve
        size="sm"
        variant="primary"
        aria-label={`Approve ${id}`}
        approved={approvedNow}
        loading={busy}
        onClick={() => void onApprove()}
      >
        Approve
      </Button>
      <RejectDialog
        id={id}
        noun="scenario"
        open={rejecting}
        onClose={() => setRejecting(false)}
        reject={(reason) => reject(projectId, id, reason)}
        onRejected={(saved) => {
          setRejecting(false);
          onDecided(saved);
        }}
      />
    </span>
  );
}
