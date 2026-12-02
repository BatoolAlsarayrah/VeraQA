import { useState } from 'react';

import { Button, FormError, useToast } from '@/components/ui';
import { errorMessage } from '@/lib';
import type { Requirement } from '@/types';

import { approve, reanalyze, returnToReview } from '../api';
import { RejectDialog } from './RejectDialog';

type Props = {
  projectId: string;
  requirement: Requirement;
  canDecide: boolean;
  next: string | null;
  onDecided: (requirement: Requirement) => void;
  onSkip: () => void;
};

type Busy = 'approve' | 'reanalyze' | 'return' | null;

const CHECK_DRAW = 480;

function pause(ms: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  return new Promise((done) => setTimeout(done, ms));
}

export function DecisionBar({ projectId, requirement, canDecide, next, onDecided, onSkip }: Props) {
  const toast = useToast();
  const [busy, setBusy] = useState<Busy>(null);
  const [approvedNow, setApprovedNow] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { id, status, decidedBy, rejectionReason, scenarios } = requirement;
  const deciding = canDecide && (status === 'pending-review' || approvedNow);
  const builtOn = scenarios.some((scenario) => scenario.status === 'approved');

  async function run(kind: Busy, action: () => Promise<void>) {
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
      const saved = await approve(projectId, id);
      setApprovedNow(true);
      await pause(CHECK_DRAW);
      onDecided(saved);
      setApprovedNow(false);
    });

  const onReanalyze = () =>
    run('reanalyze', async () => {
      await reanalyze(projectId, id);
      toast(`${id} sent for re-analysis. The original text isn’t changed.`);
    });

  const onReturn = () =>
    run('return', async () => {
      await returnToReview(projectId, id);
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
          <Button size="sm" loading={busy === 'reanalyze'} onClick={() => void onReanalyze()}>
            Re-analyze
          </Button>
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
              Approve requirement
            </Button>
          </span>
          <RejectDialog
            projectId={projectId}
            id={id}
            open={rejecting}
            onClose={() => setRejecting(false)}
            onRejected={(saved) => {
              setRejecting(false);
              onDecided(saved);
            }}
          />
        </div>
      )}
      {!deciding && status === 'pending-review' && (
        <p>Waiting for a QA lead or the project manager to decide.</p>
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
          {canDecide && !builtOn && (
            <Button size="sm" loading={busy === 'return'} onClick={() => void onReturn()}>
              Return to review
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
