import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';

import { Button, ConfirmDialog, FormError, Select, useToast } from '@/components/ui';
import { membersQuery } from '@/features/members';
import { useSession } from '@/hooks';
import { errorMessage, HttpError, paths } from '@/lib';

import { transfer } from '../api';
import { DangerRow } from './DangerRow';

type Props = { projectId: string; onHandedOver: () => void };

export function ChangeManager({ projectId, onHandedOver }: Props) {
  const { user } = useSession();
  const members = useQuery(membersQuery(projectId));
  const toast = useToast();
  const [chosen, setChosen] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const candidates = (members.data ?? []).filter(
    (member) => member.id !== user.id && member.status !== 'invited',
  );
  const next = candidates.find((member) => member.id === chosen) ?? candidates[0];

  function close() {
    setOpen(false);
    setError(null);
  }

  async function confirm() {
    if (!next) return;
    setBusy(true);
    setError(null);
    try {
      await transfer(projectId, next.id);
      toast(`${next.name} is now the project manager`);
      onHandedOver();
    } catch (reason) {
      setError(
        (reason instanceof HttpError ? reason.fields.memberId : undefined) ?? errorMessage(reason),
      );
      setBusy(false);
    }
  }

  return (
    <DangerRow
      title="Change project manager"
      caption="The new project manager gets full control. You stay on as a QA lead."
    >
      {members.isError ? (
        <>
          <p className="text-body-sm text-text-2">
            Members couldn’t load. Check your connection, then try again.
          </p>
          <Button size="sm" onClick={() => void members.refetch()}>
            Try again
          </Button>
        </>
      ) : members.isPending ? null : next ? (
        <>
          <Select
            aria-label="New project manager"
            value={next.id}
            onChange={(event) => setChosen(event.target.value)}
            className="min-w-0 flex-1 tablet:w-48 tablet:flex-none"
          >
            {candidates.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </Select>
          <Button onClick={() => setOpen(true)}>Change</Button>
          <ConfirmDialog
            open={open}
            onClose={close}
            title={`Make ${next.name} the project manager?`}
            confirmLabel="Change project manager"
            loading={busy}
            onConfirm={() => void confirm()}
          >
            <div className="flex flex-col gap-3">
              <FormError message={error} />
              <p>{next.name} gets full control. You stay on as a QA lead.</p>
            </div>
          </ConfirmDialog>
        </>
      ) : (
        <p className="text-body-sm text-text-2">
          Only someone already in the project can take over.{' '}
          <Link to={paths.members(projectId)}>Invite them from Members</Link>.
        </p>
      )}
    </DangerRow>
  );
}
