import { useState } from 'react';

import { AiDraftMark, TestDataList } from '@/components/domain';
import { Button, Field, FormError, Input, Select, Textarea } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { errorMessage } from '@/lib';
import type { BlockedReason, Defect, RunTest, Severity } from '@/types';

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
  blockedReason: BlockedReason | null;
  developers: { id: string; name: string }[];
  defaults: ReportForm;
  environment: string;
  screenshots: Shots;
  onDraft: (actualNote: string) => Promise<{
    title: string;
    severity: Severity;
    expected: string | null;
    actual: string | null;
  }>;
  onSubmit: (values: ReportForm) => Promise<Defect>;
  onReported: (defect: Defect) => void;
  onClose: () => void;
};

export function ReportFields(props: Props) {
  const { test, source, blockedReason, developers, defaults, environment, screenshots } = props;
  const { onDraft, onSubmit, onReported, onClose } = props;
  const [drafting, setDrafting] = useState(false);
  const [aiDrafted, setAiDrafted] = useState(false);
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
      form.setValue('severity', values.severity, options);
      if (values.expected !== null) form.setValue('expected', values.expected, options);
      if (values.actual !== null) form.setValue('actual', values.actual, options);
      setAiDrafted(true);
    } catch (error) {
      setDraftError(errorMessage(error));
    } finally {
      setDrafting(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <FormError message={error} />
      <ReportLinks test={test} source={source} />
      {(source.kind === 'failed' || source.kind === 'blocked') && (
        <div className="flex flex-col gap-2 rounded-control border border-ai-border bg-ai-bg p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-body-sm text-text-2">
              AI uses this test and its test data to prepare editable suggestions.
            </p>
            <div className="flex items-center gap-2">
              {aiDrafted && <AiDraftMark label />}
              <Button
                type="button"
                variant="ai"
                loading={drafting}
                disabled={busy || (source.kind === 'blocked' && !blockedReason)}
                onClick={() => void draft()}
              >
                Draft with AI
              </Button>
            </div>
          </div>
          {source.kind === 'blocked' && !blockedReason && (
            <p className="text-body-sm text-text-2">
              Select a reason for the blocked test before drafting with AI.
            </p>
          )}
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
      </div>
      <Field label="Expected" error={errors.expected?.message}>
        <Input {...register('expected')} />
      </Field>
      <Field label="Actual" error={errors.actual?.message}>
        <Textarea grow {...register('actual')} />
      </Field>
      <div className="grid gap-4 tablet:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-1">
          <h3 className="text-label text-text">Environment</h3>
          <p className="text-body text-text-2">{environment}</p>
        </section>
        <Screenshots {...screenshots} />
      </div>
      {test.testCase.testData.length > 0 && <TestDataList items={test.testCase.testData} />}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={busy}>
          Report defect
        </Button>
      </div>
    </form>
  );
}
