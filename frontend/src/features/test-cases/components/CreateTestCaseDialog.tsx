import { useQuery } from '@tanstack/react-query';
import { FormProvider } from 'react-hook-form';
import { z } from 'zod';

import { TestDataFields } from '@/components/domain';
import { Button, Dialog, Field, FormError, Input, Select } from '@/components/ui';
import { scenariosQuery } from '@/features/scenarios/api';
import { useApiForm } from '@/hooks';
import { Priority, TestCaseType, TestDataRows } from '@/types';

import { createTestCase } from '../api';
import { typeLabel } from '../words';
import { StepFields } from './StepFields';

const Form = z.object({
  scenarioId: z.string().min(1, 'Choose an approved scenario.'),
  title: z.string().trim().min(1, 'Give the test case a title.'),
  type: TestCaseType,
  precondition: z.string().trim(),
  priority: z.union([Priority, z.literal('')]),
  testData: TestDataRows,
  steps: z.array(z.object({
    action: z.string().trim().min(1, 'Say what to do in this step.'),
    expected: z.string().trim().min(1, 'Say what should happen.'),
  })).min(1, 'Add at least one step.'),
});

type Props = { projectId: string; open: boolean; onClose: () => void; onSaved: () => void };

export function CreateTestCaseDialog({ projectId, open, onClose, onSaved }: Props) {
  const scenarios = useQuery(scenariosQuery(projectId));
  const approved = (scenarios.data?.items ?? []).filter((item) => item.status === 'approved');
  const { form, onSubmit, error, busy } = useApiForm({
    schema: Form,
    defaultValues: { scenarioId: '', title: '', type: 'normal', precondition: '', priority: '', testData: [], steps: [{ action: '', expected: '' }] },
    submit: ({ priority, precondition, ...values }) => createTestCase(projectId, { ...values, priority: priority || null, precondition: precondition || null }),
    onSuccess: () => { onClose(); onSaved(); },
  });
  const { errors } = form.formState;

  return (
    <Dialog open={open} onClose={onClose} title="Add test case" size="wide">
      <FormProvider {...form}>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={error} />
          <Field label="Approved scenario" error={errors.scenarioId?.message}>
            <Select {...form.register('scenarioId')}>
              <option value="">Choose a scenario</option>
              {approved.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.title}</option>)}
            </Select>
          </Field>
          <Field label="Title" error={errors.title?.message}><Input {...form.register('title')} /></Field>
          <Field label="Type"><Select {...form.register('type')}>{TestCaseType.options.map((value) => <option key={value} value={value}>{typeLabel[value]}</option>)}</Select></Field>
          <Field label="Precondition"><Input {...form.register('precondition')} /></Field>
          <Field label="Priority"><Select {...form.register('priority')}><option value="">Not set</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></Select></Field>
          <TestDataFields />
          <StepFields />
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" loading={busy} disabled={approved.length === 0}>Add test case</Button></div>
        </form>
      </FormProvider>
    </Dialog>
  );
}
