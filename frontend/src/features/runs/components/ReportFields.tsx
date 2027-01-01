import { useState } from 'react';
import { FormProvider } from 'react-hook-form';

import { TestDataFields } from '@/components/domain';
import { Button, Field, FormError, Input, Select, Textarea } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { errorMessage } from '@/lib';
import type { Defect, RunTest, Severity } from '@/types';

import { ReportForm, type Source } from '../report';
import type { Screenshots as Shots } from '../useScreenshots';
import { ReportLinks } from './ReportLinks';
import { Screenshots } from './Screenshots';
const severities: [Severity, string][] = [
  ['critical', 'Critical'],
  ['high', 'High'],
  ['medium', 'Medium'],
  ['low', 'Low'],
];

type Props = {
  test: RunTest;
  source: Source;
  developers: { id: string; name: string }[];
  reporterName: string;
  defaults: ReportForm;
  environment: string;
  screenshots: Shots;
  canUseAI?: boolean;
  canDraft?: boolean;
  onDraft: (actualNote: string) => Promise<{
    title: string;
    description: string;
    severity: Severity;
    expected: string | null;
    actual: string | null;
  }>;
  onSubmit: (values: ReportForm) => Promise<Defect>;
  onReported: (defect: Defect) => void;
  onClose: () => void;
};

export function ReportFields(props: Props) {
  const {
    test,
    source,
    developers,
    reporterName,
    defaults,
    environment,
    screenshots,
    canUseAI = true,
    canDraft = true,
  } = props;
  const { onDraft, onSubmit, onReported, onClose } = props;
  const [drafting, setDrafting] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const {
    form,
    onSubmit: submit,
    error,
    busy,
  } = useApiForm({
    schema: ReportForm,
    defaultValues: defaults,
    submit: onSubmit,
    onSuccess: onReported,
  });
  const { register } = form;
  const { errors } = form.formState;

  async function draft() {
    setDraftError(null);
    setDrafting(true);
    try {
      const values = await onDraft(form.getValues('actual'));
      const options = {
        shouldDirty: true,
        shouldValidate: form.formState.isSubmitted,
      };
      form.setValue('title', values.title, options);
      form.setValue('description', values.description, options);
      form.setValue('severity', values.severity, options);
      if (values.expected !== null) form.setValue('expected', values.expected, options);
      if (values.actual !== null) form.setValue('actual', values.actual, options);
    } catch (error) {
      setDraftError(errorMessage(error));
    } finally {
      setDrafting(false);
    }
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <FormError message={error} />
        <p className="text-body-sm text-text-2">Reported by {reporterName}</p>
        <ReportLinks test={test} source={source} />
        {canUseAI && (source.kind === 'failed' || source.kind === 'blocked') && (
          <div className="flex flex-col gap-2 rounded-control border border-ai-border bg-ai-bg p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-body-sm text-text-2">
                AI uses this test and its test data to prepare editable suggestions.
              </p>
              <Button
                type="button"
                variant="ai"
                loading={drafting}
                disabled={busy || !canDraft}
                onClick={() => void draft()}
              >
                Draft with AI
              </Button>
            </div>
            {draftError && (
              <p role="alert" className="text-body-sm text-bad">
                {draftError}
              </p>
            )}
          </div>
        )}
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} />
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <Textarea grow {...register('description')} />
        </Field>
        <div className="grid gap-4 tablet:grid-cols-2">
          <Field label="Severity">
            <Select {...register('severity')}>
              {severities.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select {...register('priority')}>
              {severities.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Assigned developer" error={errors.assigneeId?.message}>
          <Select {...register('assigneeId')}>
            <option value="" disabled>
              Choose a developer
            </option>
            {developers.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Expected" error={errors.expected?.message}>
          <Input {...register('expected')} />
        </Field>
        <Field label="Actual" error={errors.actual?.message}>
          <Textarea grow {...register('actual')} />
        </Field>
        <TestDataFields />
        <div className="grid gap-4 tablet:grid-cols-2">
          <section className="flex min-w-0 flex-col gap-1">
            <h3 className="text-label text-text">Environment</h3>
            <p className="text-body text-text-2">{environment}</p>
          </section>
          <Screenshots {...screenshots} />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            Report defect
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
