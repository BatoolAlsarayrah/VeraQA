import { useEffect, useId, useRef } from 'react';
import { useFieldArray } from 'react-hook-form';

import { Button, FormError, Input, useToast } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { EnvironmentsInput, type Settings } from '@/types';

import { saveSettings } from '../api';

type Props = {
  projectId: string;
  onDirty: (dirty: boolean) => void;
  environments: Settings['environments'];
};

const rows = (environments: string[]) => environments.map((name) => ({ name }));

export function EnvironmentsForm({ projectId, onDirty, environments }: Props) {
  const toast = useToast();
  const { form, onSubmit, error, busy } = useApiForm({
    schema: EnvironmentsInput,
    defaultValues: { environments: rows(environments) },
    submit: (values) => saveSettings(projectId, values),
    onSuccess: (saved) => {
      form.reset({ environments: rows(saved.environments) });
      toast('Environments saved');
    },
  });
  const list = useFieldArray({ control: form.control, name: 'environments' });
  const { errors, isDirty } = form.formState;
  const id = useId();
  const removed = useRef<number | null>(null);

  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);

  // Remove takes its own button away, so focus moves to the row that took its place.
  useEffect(() => {
    if (removed.current === null) return;
    const index = Math.min(removed.current, list.fields.length - 1);
    removed.current = null;
    form.setFocus(`environments.${index}.name`);
  }, [list.fields, form]);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
      <FormError message={error} />
      <ul className="flex flex-col gap-2">
        {list.fields.map((row, index) => {
          const problem = errors.environments?.[index];
          const message = problem?.name?.message ?? problem?.message;
          const label = `Environment ${String(index + 1)}`;
          const hint = `${id}-${String(index)}`;
          return (
            <li key={row.id} className="flex flex-col gap-1">
              <div className="flex gap-2">
                <Input
                  aria-label={label}
                  aria-invalid={Boolean(message)}
                  aria-describedby={message ? hint : undefined}
                  placeholder="For example, Staging, Chrome 130"
                  className="min-w-0 flex-1"
                  {...form.register(`environments.${index}.name`)}
                />
                {list.fields.length > 1 && (
                  <Button
                    variant="ghost"
                    icon="x"
                    aria-label={`Remove ${label.toLowerCase()}`}
                    onClick={() => {
                      removed.current = index;
                      list.remove(index);
                    }}
                  />
                )}
              </div>
              {message && (
                <p id={hint} className="text-body-sm text-bad">
                  {message}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button icon="plus" size="sm" onClick={() => list.append({ name: '' })}>
          Add environment
        </Button>
      </div>
      <Button type="submit" variant="primary" loading={busy} className="mt-1 self-start">
        Save changes
      </Button>
    </form>
  );
}
