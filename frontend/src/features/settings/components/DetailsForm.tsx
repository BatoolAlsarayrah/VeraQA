import { useEffect } from 'react';

import { Button, Field, FormError, Input, Textarea, useToast } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { DetailsInput, type Settings } from '@/types';

import { saveSettings } from '../api';

type Props = { projectId: string; onDirty: (dirty: boolean) => void; settings: Settings };

export function DetailsForm({ projectId, onDirty, settings }: Props) {
  const toast = useToast();
  const { form, onSubmit, error, busy } = useApiForm({
    schema: DetailsInput,
    defaultValues: {
      name: settings.name,
      description: settings.description,
      targetDate: settings.targetDate,
    },
    submit: (values) => saveSettings(projectId, values),
    onSuccess: (saved) => {
      form.reset({
        name: saved.name,
        description: saved.description,
        targetDate: saved.targetDate,
      });
      toast('Project details saved');
    },
  });
  const { errors, isDirty } = form.formState;

  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);
  const { prefixes } = settings;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={error} />
      <div className="grid gap-3.5 tablet:grid-cols-2">
        <Field label="Project name" error={errors.name?.message}>
          <Input autoComplete="off" {...form.register('name')} />
        </Field>
        <Field label="ID prefixes" help="The same in every project.">
          <Input
            readOnly
            value={[
              prefixes.requirement,
              prefixes.scenario,
              prefixes.testCase,
              prefixes.defect,
            ].join(', ')}
          />
        </Field>
      </div>
      <Field label="Description" optional error={errors.description?.message}>
        <Textarea rows={3} {...form.register('description')} />
      </Field>
      <Field label="Target date" optional error={errors.targetDate?.message}>
        <Input
          type="date"
          {...form.register('targetDate', { setValueAs: (value: string) => value || null })}
        />
      </Field>
      <Button type="submit" variant="primary" loading={busy} className="self-start">
        Save changes
      </Button>
    </form>
  );
}
