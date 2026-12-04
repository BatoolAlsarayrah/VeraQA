import { useEffect, useRef } from 'react';
import { useFieldArray } from 'react-hook-form';
import { z } from 'zod';

import { Button, Field, FormError, Input, Panel, Select, Textarea } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { Priority, type Scenario, ScenarioInput } from '@/types';

import { editScenario } from '../api';

const Form = ScenarioInput.extend({
  precondition: z.string().trim(),
  priority: z.union([Priority, z.literal('')]),
  testData: z.array(
    z.object({
      label: z.string().trim().min(1, 'Name this value, or remove the row.'),
      value: z.string().trim(),
    }),
  ),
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
  const rows = useFieldArray({ control: form.control, name: 'testData' });
  const { errors } = form.formState;
  const step = useRef<'add' | 'focus' | 'done'>(toTestData ? 'add' : 'done');
  const empty = rows.fields.length === 0;

  useEffect(() => {
    if (step.current === 'add' && empty) {
      step.current = 'focus';
      rows.append({ label: '', value: '' }, { shouldFocus: false });
      return;
    }
    if (step.current === 'done' || empty) return;
    step.current = 'done';
    form.setFocus('testData.0.label');
  }, [empty, rows, form]);

  return (
    <Panel>
      <form
        onSubmit={onSubmit}
        noValidate
        aria-label={`Edit ${id}`}
        className="flex flex-col gap-5"
      >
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
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1.5 text-label text-text">Test data</legend>
          {rows.fields.length === 0 && (
            <p className="text-body-sm text-text-2">No test data yet.</p>
          )}
          {rows.fields.map((row, index) => {
            const message = errors.testData?.[index]?.label?.message;
            return (
              <div key={row.id} className="flex flex-col gap-1">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 tablet:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]">
                  <Input
                    aria-label={`Name of value ${String(index + 1)}`}
                    aria-invalid={Boolean(message)}
                    placeholder="Name, for example Email"
                    {...form.register(`testData.${index}.label`)}
                  />
                  <Input
                    aria-label={`Value ${String(index + 1)}`}
                    placeholder="Value"
                    className="max-tablet:col-start-1 max-tablet:row-start-2"
                    {...form.register(`testData.${index}.value`)}
                  />
                  <Button
                    variant="ghost"
                    icon="x"
                    aria-label={`Remove value ${String(index + 1)}`}
                    onClick={() => rows.remove(index)}
                    className="max-tablet:row-span-2 max-tablet:self-center"
                  />
                </div>
                {message && <p className="text-body-sm text-bad">{message}</p>}
              </div>
            );
          })}
          <Button
            icon="plus"
            size="sm"
            className="self-start"
            onClick={() => rows.append({ label: '', value: '' }, { shouldFocus: true })}
          >
            Add test data
          </Button>
        </fieldset>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            Save changes
          </Button>
        </div>
      </form>
    </Panel>
  );
}
