import type { Requirement } from '@/types';

type Props = {
  requirement: Requirement;
  canDecide: boolean;
};

export function DecisionBar({ requirement, canDecide }: Props) {
  const { status, decidedBy, rejectionReason } = requirement;
  if (canDecide && status === 'pending-review') return null;

  return (
    <div className="sticky bottom-0 z-2 flex flex-col gap-1 border-t border-border bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-body-sm text-text-2 transition-theme tablet:px-6 tablet:py-4">
      {status === 'pending-review' && (
        <p>Waiting for a QA lead or the project manager to decide.</p>
      )}
      {status !== 'pending-review' && (
        <p>{decidedBy ? `Decided by ${decidedBy.name}.` : 'Decided.'}</p>
      )}
      {status === 'rejected' && rejectionReason && (
        <p className="text-text">
          <span className="font-semibold">Reason: </span>
          {rejectionReason}
        </p>
      )}
    </div>
  );
}
