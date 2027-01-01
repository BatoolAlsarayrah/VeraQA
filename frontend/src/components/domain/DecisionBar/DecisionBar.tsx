import { type ReactNode, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { useToast } from '@/components/ui/Toast';
import { errorMessage, pause } from '@/lib';
import type { ReviewStatus } from '@/types';

import { RejectDialog } from '../RejectDialog';

type Action = { label: string; run: () => Promise<void> };

type Props<T> = {
  id: string;
  noun: string;
  status: ReviewStatus;
  decidedBy?: { name: string } | null;
  rejectionReason?: string | null;
  canDecide: boolean;
  canReturn: boolean;
  next: string | null;
  actions?: Action[];
  extra?: ReactNode;
  approve: () => Promise<T>;
  reject: (reason: string) => Promise<T>;
  returnToReview: () => Promise<unknown>;
  onDecided: (item: T) => void;
  onSkip: () => void;
};

const CHECK_DRAW = 480;

export function DecisionBar<T>({
  id,
  noun,
  status,
  decidedBy,
  rejectionReason,
  canDecide,
  canReturn,
  next,
  actions = [],
  extra,
  approve,
  reject,
  returnToReview,
  onDecided,
  onSkip,
}: Props<T>) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [approvedNow, setApprovedNow] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deciding = canDecide && (status === 'pending-review' || approvedNow);

  async function run(kind: string, action: () => Promise<void>) {
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(null);
    }
  }

  const onApprove = () =>
    run('approve', async () => {
      const saved = await approve();
      setApprovedNow(true);
      await pause(CHECK_DRAW);
      onDecided(saved);
      setApprovedNow(false);
    });

  const onReturn = () =>
    run('return', async () => {
      await returnToReview();
      toast(`${id} is back in Pending review.`);
    });

  return (
    <div className="sticky bottom-0 z-2 flex flex-col gap-2 border-t border-border bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-body-sm text-text-2 transition-theme tablet:px-6 tablet:py-4">
      <FormError message={error} />
      {deciding && (
        <div className="flex flex-wrap items-center gap-2">
          {next && (
            <Button variant="ghost" size="sm" onClick={onSkip}>
              Skip to <span className="text-id">{next}</span>
            </Button>
          )}
          {actions.map((action) => (
            <Button
              key={action.label}
              size="sm"
              loading={busy === action.label}
              onClick={() => void run(action.label, action.run)}
            >
              {action.label}
            </Button>
          ))}
          {extra}
          <span className="ml-auto flex gap-2 max-tablet:w-full max-tablet:[&>*]:flex-1">
            <Button variant="danger" onClick={() => setRejecting(true)}>
              Reject
            </Button>
            <Button
              variant="primary"
              approved={approvedNow}
              loading={busy === 'approve'}
              onClick={() => void onApprove()}
            >
              {`Approve ${noun}`}
            </Button>
          </span>
          <RejectDialog
            id={id}
            noun={noun}
            open={rejecting}
            onClose={() => setRejecting(false)}
            reject={reject}
            onRejected={(saved) => {
              setRejecting(false);
              onDecided(saved);
            }}
          />
        </div>
      )}
      {!deciding && status === 'pending-review' && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p>Waiting for a project member with approval access to decide.</p>
          {extra}
        </div>
      )}
      {!deciding && status !== 'pending-review' && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            <p>{decidedBy ? `Decided by ${decidedBy.name}.` : 'Decided.'}</p>
            {status === 'rejected' && rejectionReason && (
              <p className="text-text">
                <span className="font-semibold">Reason: </span>
                {rejectionReason}
              </p>
            )}
          </div>
          {((canDecide && canReturn) || extra) && (
            <span className="flex flex-wrap items-center gap-2 max-tablet:w-full max-tablet:[&>*]:flex-1">
              {canDecide && canReturn && (
                <Button size="sm" loading={busy === 'return'} onClick={() => void onReturn()}>
                  Return to review
                </Button>
              )}
              {extra}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
