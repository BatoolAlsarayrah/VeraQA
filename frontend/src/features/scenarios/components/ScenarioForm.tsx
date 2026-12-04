import { FormProvider } from 'react-hook-form';
import { z } from 'zod';

import { DiscardChanges, TestDataFields } from '@/components/domain';
import { Button, Field, FormError, Input, Panel, Select, Textarea } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { Priority, type Scenario, ScenarioInput, TestDataRows } from '@/types';

import { editScenario } from '../api';

const Form = ScenarioInput.extend({
  precondition: z.string().trim(),
  priority: z.union([Priority, z.literal('')]),
  testData: TestDataRows,
});

type Props = {
  projectId: string;
  scenario: Scenario;
  canPrioritize: boolean;
  toTestData?: boolean;
  onClose: () => void;
  onSaved: (scenario: Scenario) => void;
};

export function ScenarioForm({
  projectId,
  scenario,
  canPrioritize,
  toTestData = false,
  onClose,
  onSaved,
}: Props) {
  const { id, title, description, precondition, type, priority, testData } = scenario;
  const { form, onSubmit, error, busy } = useApiForm({
    schema: Form,
    defaultValues: {
      title,
      description,
      precondition: precondition ?? '',
      type,
      priority: priority ?? '',
      testData,
    },
    submit: ({ priority: level, ...values }) =>
      editScenario(
        projectId,
        id,
        { ...values, precondition: values.precondition || null },
        level || undefined,
      ),
    onSuccess: onSaved,
  });
  const { errors } = form.formState;

  return (
    <Panel>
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
          <Field label="What this scenario checks" optional>
            <Textarea rows={3} {...form.register('description')} />
          </Field>
          <Field label="Precondition" optional>
            <Input {...form.register('precondition')} />
          </Field>
          <div className="grid gap-4 tablet:grid-cols-2">
            <Field label="Type">
              <Select {...form.register('type')}>
                <option value="positive">Positive</option>
                <option value="negative">Negative</option>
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
          <TestDataFields focus={toTestData} />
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
    </Panel>
  );
}
