import { useState } from 'react';
import { useNavigate } from 'react-router';

import { DiscardChanges } from '@/components/domain';
import {
  Button,
  Field,
  FormError,
  Input,
  LinkButton,
  Panel,
  Select,
  useToast,
} from '@/components/ui';
import { useApiForm } from '@/hooks';
import { paths } from '@/lib';
import { type Person, RunInput, type TestCaseSummary } from '@/types';

import { startRun } from '../api';
import { saved } from '../arrived';
import { runName } from '../words';
import { PickTests } from './PickTests';

type Props = {
  projectId: string;
  cases: TestCaseSummary[];
  people: Person[];
  environments: string[];
};

export function RunForm({ projectId, cases, people, environments }: Props) {
  const toast = useToast();
  const navigate = useNavigate();
  const [assignees, setAssignees] = useState<Record<string, string | null>>(() =>
    Object.fromEntries(
      cases.map((item) => {
        const id = item.assignee?.id ?? null;
        return [item.id, people.some((person) => person.id === id) ? id : null];
      }),
    ),
  );
  const { form, onSubmit, error, busy } = useApiForm({
    schema: RunInput,
    defaultValues: { name: '', environment: environments[0] ?? '', entries: [] },
    submit: (values) => startRun(projectId, values),
    onSuccess: async (run) => {
      toast(`${runName(run)} started`);
      await navigate(paths.run(projectId, String(run.number)), saved);
    },
  });
  const { register, formState, watch, setValue } = form;
  const entries = watch('entries');
  const selected = new Set(entries.map((entry) => entry.testCaseId));
  const errors: Record<string, string> = {};
  entries.forEach((entry, index) => {
    const problem = formState.errors.entries?.[index];
    const text = problem?.testCaseId?.message ?? problem?.assigneeId?.message;
    if (text) errors[entry.testCaseId] = text;
  });
  const listError = formState.errors.entries?.message ?? formState.errors.entries?.root?.message;

  function save(on: Set<string>, who: Record<string, string | null>) {
    setValue(
      'entries',
      cases
        .filter((item) => on.has(item.id))
        .map((item) => ({ testCaseId: item.id, assigneeId: who[item.id] ?? null })),
      { shouldDirty: true, shouldValidate: formState.isSubmitted },
    );
  }

  function toggle(ids: string[], on: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    save(next, assignees);
  }

  function assign(ids: string[], person: string | null) {
    const next = { ...assignees, ...Object.fromEntries(ids.map((id) => [id, person])) };
    setAssignees(next);
    save(selected, next);
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <DiscardChanges title="Discard this new run?" dirty={formState.isDirty && !busy} />
      <FormError message={error} />
      <Panel>
        <div className="grid gap-4 tablet:grid-cols-2">
          <Field label="Run name" error={formState.errors.name?.message}>
            <Input placeholder="Sprint 5 regression" autoComplete="off" {...register('name')} />
          </Field>
          <Field label="Environment" error={formState.errors.environment?.message}>
            <Select {...register('environment')}>
              {environments.map((environment) => (
                <option key={environment}>{environment}</option>
              ))}
            </Select>
          </Field>
        </div>
      </Panel>
      <PickTests
        cases={cases}
        people={people}
        selected={selected}
        assignees={assignees}
        errors={errors}
        onToggle={toggle}
        onAssign={(id, person) => assign([id], person)}
        onAssignSelected={(person) => assign([...selected], person)}
      />
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        {listError && (
          <p role="alert" className="mr-auto text-body-sm text-bad">
            {listError}
          </p>
        )}
        <LinkButton variant="ghost" to={paths.runs(projectId)}>
          Cancel
        </LinkButton>
        <Button type="submit" variant="primary" loading={busy}>
          {selected.size
            ? `Start run with ${String(selected.size)} ${selected.size === 1 ? 'test' : 'tests'}`
            : 'Start run'}
        </Button>
      </div>
    </form>
  );
}
