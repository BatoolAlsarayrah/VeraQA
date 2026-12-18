import { useState } from 'react';

import { ConfirmDialog, FormError, Select, useToast } from '@/components/ui';
import { counted, errorMessage, roleLabels } from '@/lib';
import { InviteRole, type Member } from '@/types';

import { changeRole } from '../api';
import { roleHints, roleNoun, roles } from '../roles';

type Props = { projectId: string; member: Member };

function stays(member: Member) {
  const { assigned = 0, done = 0, unit = 'items' } = member.workload ?? {};
  const left = assigned - done;
  if (left <= 0) return null;
  const what = counted(left, unit === 'defects' ? 'open defect' : 'unfinished item');
  return `Their ${what} ${left === 1 ? 'stays' : 'stay'} assigned to them. Reassign ${left === 1 ? 'it' : 'them'} if needed.`;
}

export function ChangeRole({ projectId, member }: Props) {
  const toast = useToast();
  const [next, setNext] = useState<InviteRole | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setNext(null);
    setError(null);
  }

  async function save(role: InviteRole) {
    setBusy(true);
    setError(null);
    try {
      await changeRole(projectId, member.id, role);
      close();
      toast(`${member.name} is now a ${roleNoun(role)}`);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  const note = stays(member);

  return (
    <>
      <Select
        aria-label={`Role for ${member.name}`}
        value={member.role}
        onChange={(event) => {
          const role = InviteRole.safeParse(event.target.value);
          if (role.success && role.data !== member.role) setNext(role.data);
        }}
        className="w-full tablet:max-w-40"
      >
        {roles.map((role) => (
          <option key={role} value={role}>
            {roleLabels[role]}
          </option>
        ))}
      </Select>
      <ConfirmDialog
        open={next !== null}
        onClose={close}
        title={next ? `Make ${member.name} a ${roleNoun(next)}?` : ''}
        confirmLabel="Change role"
        loading={busy}
        onConfirm={() => {
          if (next) void save(next);
        }}
      >
        {next && (
          <div className="flex flex-col gap-3">
            <FormError message={error} />
            <p>{roleHints[next]}</p>
            {note && <p>{note}</p>}
          </div>
        )}
      </ConfirmDialog>
    </>
  );
}
