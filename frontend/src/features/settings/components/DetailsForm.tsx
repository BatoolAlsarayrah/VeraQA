import { DiscardChanges } from '@/components/domain';
import { Button, Field, FormError, Input, Textarea, useToast } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { DetailsInput, type Settings } from '@/types';

import { saveSettings } from '../api';

type Props = { projectId: string; settings: Settings };

export function DetailsForm({ projectId, settings }: Props) {
  const toast = useToast();
  const { form, onSubmit, error, busy } = useApiForm({
    schema: DetailsInput,
    defaultValues: { name: settings.name, description: settings.description },
    submit: (values) => saveSettings(projectId, values),
    onSuccess: (saved) => {
      form.reset({ name: saved.name, description: saved.description });
      toast('Project details saved');
    },
  });
  const { errors, isDirty } = form.formState;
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
      <Button type="submit" variant="primary" loading={busy} className="self-start">
        Save changes
      </Button>
      <DiscardChanges
        dirty={isDirty && !busy}
        title="Discard your changes to the project details?"
      />
    </form>
  );
}
