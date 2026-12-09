import { EvidenceChip } from '@/components/domain';
import { Button, Field, FormError, Input, Select, Textarea } from '@/components/ui';
import { useApiForm } from '@/hooks';
import type { Defect, RunTest, Severity } from '@/types';

import { ReportForm, type Source } from '../report';
import { ReportLinks } from './ReportLinks';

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
  defaults: ReportForm;
  onSubmit: (values: ReportForm) => Promise<Defect>;
  onReported: (defect: Defect) => void;
  onClose: () => void;
};

export function ReportFields(props: Props) {
  const { test, source, developers, defaults, onSubmit, onReported, onClose } = props;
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
  const environments = test.environments.includes(defaults.environment)
    ? test.environments
    : [defaults.environment, ...test.environments];

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <FormError message={error} />
      <ReportLinks test={test} source={source} />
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
        <Field label="Environment" error={errors.environment?.message}>
          <Select {...register('environment')}>
            {environments.map((environment) => (
              <option key={environment}>{environment}</option>
            ))}
          </Select>
        </Field>
        <section className="flex min-w-0 flex-col gap-2">
          <h3 className="text-label text-text">Evidence</h3>
          {test.evidence.length > 0 ? (
            <ul aria-label="Evidence on the defect" className="flex flex-col gap-2">
              {test.evidence.map((file) => (
                <EvidenceChip key={file.id} file={file} />
              ))}
            </ul>
          ) : (
            <p className="text-body-sm text-text-3">No screenshot attached.</p>
          )}
        </section>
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
  );
}
