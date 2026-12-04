import { useState } from 'react';

import { Button, useToast } from '@/components/ui';
import { errorMessage } from '@/lib';
import type { Scenario } from '@/types';

import { returnToReview } from '../api';
import { decision } from '../story';

type Props = { projectId: string; scenario: Scenario; canDecide: boolean };

export function RejectedNote({ projectId, scenario, canDecide }: Props) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function onReturn() {
    setBusy(true);
    try {
      await returnToReview(projectId, scenario.id);
      toast(`${scenario.id} is back in Pending review.`);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Rejected"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-panel border border-bad-border bg-bad-bg px-4 py-4 transition-theme tablet:px-6"
    >
      <div className="flex min-w-0 flex-col gap-1 text-body">
        {scenario.rejectionReason && (
          <p className="text-text">
            <span className="font-semibold">Reason: </span>
            {scenario.rejectionReason}
          </p>
        )}
        <p className="text-body-sm text-text-2">{decision(scenario)}</p>
      </div>
      {canDecide && (
        <Button loading={busy} onClick={() => void onReturn()}>
          Return to review
        </Button>
      )}
    </section>
  );
}
