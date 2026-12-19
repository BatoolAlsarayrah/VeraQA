import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button, ConfirmDialog, FormError, useToast } from '@/components/ui';
import { counted, errorMessage, HttpError, paths } from '@/lib';
import type { Settings } from '@/types';

import { deleteProject, forget } from '../api';
import { DangerRow } from './DangerRow';

type Props = { projectId: string; name: string; counts: Settings['counts'] };

const list = new Intl.ListFormat('en', { type: 'conjunction' });

function lost({ requirements, testCases, runs, defects }: Settings['counts']) {
  const items = (
    [
      [requirements, 'requirement'],
      [testCases, 'test case'],
      [runs, 'run'],
      [defects, 'defect'],
    ] as const
  )
    .filter(([count]) => count > 0)
    .map(([count, one]) => counted(count, one));
  return items.length > 0
    ? `${list.format(items)} will be deleted for everyone.`
    : 'The project will be deleted for everyone.';
}

export function DeleteProject({ projectId, name, counts }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setOpen(false);
    setError(null);
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await deleteProject(projectId, name);
    } catch (reason) {
      setError(
        (reason instanceof HttpError ? reason.fields.confirmName : undefined) ??
          errorMessage(reason),
      );
      setBusy(false);
      return;
    }
    // Leave the project's screens before dropping their data, so nothing refetches a deleted project.
    await navigate(paths.projects, { replace: true, state: { focus: true } });
    forget(projectId);
    toast(`${name} deleted`);
  }

  return (
    <DangerRow
      title="Delete project"
      caption="Removes every requirement, test, result and defect. This can’t be undone."
    >
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete project
      </Button>
      <ConfirmDialog
        open={open}
        onClose={close}
        title={`Delete ${name}?`}
        confirmLabel="Delete forever"
        variant="danger-fill"
        loading={busy}
        onConfirm={() => void confirm()}
        typed={{ label: 'Project name', value: name }}
      >
        <div className="flex flex-col gap-3">
          <FormError message={error} />
          <p>{lost(counts)} Type the project name to confirm.</p>
        </div>
      </ConfirmDialog>
    </DangerRow>
  );
}
