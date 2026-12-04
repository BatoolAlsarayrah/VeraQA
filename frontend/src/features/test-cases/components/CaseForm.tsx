import { FormProvider } from 'react-hook-form';
import { z } from 'zod';

import { DiscardChanges, TestDataFields } from '@/components/domain';
import { Button, Field, FormError, Input, Select } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { Priority, type TestCase, TestCaseInput, TestCaseType, TestDataRows } from '@/types';

import { editTestCase } from '../api';
import { typeLabel } from '../words';
import { StepFields } from './StepFields';

const Form = TestCaseInput.extend({
  precondition: z.string().trim(),
  priority: z.union([Priority, z.literal('')]),
  testData: TestDataRows,
});

type Props = {
  projectId: string;
  testCase: TestCase;
  canPrioritize: boolean;
  onClose: () => void;
  onSaved: (testCase: TestCase) => void;
};

export function CaseForm({ projectId, testCase, canPrioritize, onClose, onSaved }: Props) {
  const { id, title, type, precondition, priority, testData, steps } = testCase;
  const { form, onSubmit, error, busy } = useApiForm({
    schema: Form,
    defaultValues: {
      title,
      type,
      precondition: precondition ?? '',
      priority: priority ?? '',
      testData,
      steps: steps.map(({ action, expected }) => ({ action, expected })),
    },
    submit: ({ priority: level, ...values }) =>
      editTestCase(
        projectId,
        id,
        { ...values, precondition: values.precondition || null },
        level || undefined,
      ),
    onSuccess: onSaved,
  });
  const { errors } = form.formState;

  return (
    <FormProvider {...form}>
      <form
        onSubmit={onSubmit}
        noValidate
        aria-label={`Edit ${id}`}
        className="flex flex-col gap-5"
      >
        <DiscardChanges id={id} dirty={form.formState.isDirty && !busy} />
        <FormError message={error} />
        <Field label="Title" error={errors.title?.message}>
          <Input {...form.register('title')} />
        </Field>
        <Field label="Precondition" optional>
          <Input {...form.register('precondition')} />
        </Field>
        <div className="grid gap-4 tablet:grid-cols-2">
          <Field label="Type">
            <Select {...form.register('type')}>
              {TestCaseType.options.map((value) => (
                <option key={value} value={value}>
                  {typeLabel[value]}
                </option>
              ))}
            </Select>
          </Field>
          {canPrioritize && (
            <Field label="Priority">
              <Select {...form.register('priority')}>
                {!priority && <option value="">Not set</option>}
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </Field>
          )}
        </div>
        <TestDataFields />
        <StepFields />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            Save changes
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
