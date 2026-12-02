import { useState } from 'react';

import { RejectDialog } from '@/components/domain';
import { Button, useToast } from '@/components/ui';
import { errorMessage, pause } from '@/lib';
import type { Scenario } from '@/types';

import { approve, reject, returnToReview } from '../api';

type Props = {
  projectId: string;
  scenario: Scenario;
  canDecide: boolean;
  canEdit: boolean;
  onEdit: () => void;
  onDecided: (scenario: Scenario) => void;
};

const CHECK_DRAW = 480;

export function ScenarioActions({
  projectId,
  scenario,
  canDecide,
  canEdit,
  onEdit,
  onDecided,
}: Props) {
  const toast = useToast();
  const { id, status, testCases } = scenario;
  const [busy, setBusy] = useState<'approve' | 'return' | null>(null);
  const [approvedNow, setApprovedNow] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const deciding = canDecide && (status === 'pending-review' || approvedNow);
  const builtOn = testCases.some((entry) => entry.status === 'approved');

  async function onApprove() {
    setBusy('approve');
    try {
      const saved = await approve(projectId, id);
      setApprovedNow(true);
      await pause(CHECK_DRAW);
      onDecided(saved);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(null);
      setApprovedNow(false);
    }
  }

  async function onReturn() {
    setBusy('return');
    try {
      await returnToReview(projectId, id);
      toast(`${id} is back in Pending review.`);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {canEdit && <Button onClick={onEdit}>Edit</Button>}
      {deciding && (
        <>
          <Button variant="danger" onClick={() => setRejecting(true)}>
            Reject
          </Button>
          <Button
            variant="primary"
            approved={approvedNow}
            loading={busy === 'approve'}
            onClick={() => void onApprove()}
          >
            Approve scenario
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
        </>
      )}
      {!deciding && canDecide && status === 'approved' && !builtOn && (
        <Button loading={busy === 'return'} onClick={() => void onReturn()}>
          Return to review
        </Button>
      )}
    </>
  );
}
