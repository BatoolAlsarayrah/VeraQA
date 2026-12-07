import { type ReactNode, useState } from 'react';

import { Button, Dialog, Field, FormError, Select, useToast } from '@/components/ui';
import { addToRun } from '@/features/runs';
import { counted, errorMessage } from '@/lib';
import type { RunSummary } from '@/types';

export type Choice = { run: RunSummary; ids: string[] };

type Props = {
  projectId: string;
  title: ReactNode;
  choices: Choice[];
  single: boolean;
  open: boolean;
  onClose: () => void;
};

const runName = ({ number, name }: RunSummary) => `Run ${String(number)} · ${name}`;

export function AddToRun({ projectId, title, choices, single, open, onClose }: Props) {
  const toast = useToast();
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const choice = choices.find((entry) => entry.run.number === picked) ?? choices[0];

  if (!choice) return null;
  const { run, ids } = choice;
  const what = single ? (ids[0] ?? '') : counted(ids.length, 'test case');

  async function add() {
    setBusy(true);
    setError(null);
    try {
      await addToRun(projectId, run.number, ids);
      toast(`${what} added to ${runName(run)}`);
      onClose();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={title} size="sm">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={error} />
        <Field
          label="Test run"
          help={
            single
              ? 'Only active runs it isn’t in yet are listed.'
              : `${counted(ids.length, 'approved test case')} ${ids.length === 1 ? 'isn’t' : 'aren’t'} in this run yet.`
          }
        >
          <Select
            value={String(run.number)}
            onChange={(event) => setPicked(Number(event.target.value))}
          >
            {choices.map((entry) => (
              <option key={entry.run.number} value={entry.run.number}>
                {runName(entry.run)}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            {single ? 'Add to run' : `Add ${String(ids.length)} to run`}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
