import { useEffect, useState } from 'react';

import { Button, Field, FormError, Input, Textarea, useToast } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { DetailsInput, type Settings } from '@/types';

import { saveProjectImage, saveSettings } from '../api';
import { ProjectImageForm } from './ProjectImageForm';

type Props = { projectId: string; onDirty: (dirty: boolean) => void; settings: Settings };

export function DetailsForm({ projectId, onDirty, settings }: Props) {
  const toast = useToast();
  const fixedPrefixes = [settings.prefixes.requirement, settings.prefixes.scenario, settings.prefixes.testCase, settings.prefixes.defect];
  const prefixText = (projectPrefix: string) => [projectPrefix, ...fixedPrefixes].filter(Boolean).join(', ');
  const customPrefix = (value: string) => value.split(',').map((prefix) => prefix.trim().toUpperCase()).filter((prefix) => prefix && !fixedPrefixes.includes(prefix as (typeof fixedPrefixes)[number])).join(',');
  const [prefixDraft, setPrefixDraft] = useState(prefixText(settings.projectPrefix));
  const [projectImage, setProjectImage] = useState<File | null>(null);
  const [projectImageError, setProjectImageError] = useState<string | undefined>();
  const { form, onSubmit, error, busy } = useApiForm({
    schema: DetailsInput,
    defaultValues: {
      name: settings.name,
      description: settings.description,
      targetDate: settings.targetDate,
      projectPrefix: settings.projectPrefix,
    },
    submit: async (values) => {
      if (projectImageError) throw new Error(projectImageError);
      const saved = await saveSettings(projectId, values);
      if (projectImage) await saveProjectImage(projectId, projectImage);
      return saved;
    },
    onSuccess: (saved) => {
      form.reset({
        name: saved.name,
        description: saved.description,
        targetDate: saved.targetDate,
        projectPrefix: saved.projectPrefix,
      });
      setPrefixDraft(prefixText(saved.projectPrefix));
      setProjectImage(null);
      setProjectImageError(undefined);
      toast('Project details saved');
    },
  });
  const { errors, isDirty } = form.formState;

  useEffect(() => onDirty(isDirty || Boolean(projectImage)), [isDirty, onDirty, projectImage]);
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={error} />
      <div className="grid gap-3.5 tablet:grid-cols-2">
        <Field label="Project name" error={errors.name?.message}>
          <Input autoComplete="off" {...form.register('name')} />
        </Field>
        <Field label="ID prefixes" error={errors.projectPrefix?.message}>
          <Input
            value={prefixDraft}
            onChange={(event) => {
              const value = event.target.value;
              setPrefixDraft(value);
              form.setValue('projectPrefix', customPrefix(value), { shouldDirty: true, shouldValidate: true });
            }}
          />
        </Field>
        <Field label="Description" optional error={errors.description?.message} className="tablet:col-span-2">
          <Textarea rows={3} {...form.register('description')} />
        </Field>
        <Field label="Target date" optional error={errors.targetDate?.message}>
          <Input
            type="date"
            {...form.register('targetDate', { setValueAs: (value: string) => value || null })}
          />
        </Field>
        <ProjectImageForm
          projectId={projectId}
          name={settings.name}
          file={projectImage}
          error={projectImageError}
          onFileChange={setProjectImage}
          onErrorChange={setProjectImageError}
        />
      </div>
      <Button type="submit" variant="primary" loading={busy} className="self-start">
        Save changes
      </Button>
    </form>
  );
}
