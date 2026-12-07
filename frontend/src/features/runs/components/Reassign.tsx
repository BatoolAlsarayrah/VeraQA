import { useState } from 'react';

import { useToast } from '@/components/ui';
import { errorMessage } from '@/lib';
import type { Person, RunEntry } from '@/types';

import { reassign } from '../api';
import { AssigneeSelect } from './AssigneeSelect';

type Props = {
  projectId: string;
  run: number;
  entry: RunEntry;
  people: Person[];
};

export function Reassign({ projectId, run, entry, people }: Props) {
  const toast = useToast();
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const { testCase, assignee } = entry;
  const options =
    assignee && !people.some((person) => person.id === assignee.id)
      ? [assignee, ...people]
      : people;

  async function pick(id: string | null) {
    setPicked(id);
    try {
      await reassign(projectId, run, testCase.id, id);
      const name = options.find((person) => person.id === id)?.name;
      toast(name ? `${testCase.id} assigned to ${name}` : `${testCase.id} is unassigned`);
    } catch (reason) {
      toast(errorMessage(reason));
    } finally {
      setPicked(undefined);
    }
  }

  return (
    <AssigneeSelect
      aria-label={`Who runs ${testCase.id}`}
      people={options}
      value={picked === undefined ? (assignee?.id ?? null) : picked}
      aria-busy={picked !== undefined}
      onPick={(id) => void pick(id)}
      className="min-w-0"
    />
  );
}
