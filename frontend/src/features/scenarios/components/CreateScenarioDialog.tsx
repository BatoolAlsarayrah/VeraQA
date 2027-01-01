import { useQuery } from '@tanstack/react-query';
import { FormProvider } from 'react-hook-form';
import { z } from 'zod';

import { TestDataFields } from '@/components/domain';
import { Button, Dialog, Field, FormError, Input, Select, Textarea } from '@/components/ui';
import { requirementsQuery } from '@/features/requirements/api';
import { useApiForm } from '@/hooks';
import { Priority, TestDataRows } from '@/types';

import { createScenario } from '../api';

const Form = z.object({
  requirementId: z.string().min(1, 'Choose an approved requirement.'),
  title: z.string().trim().min(1, 'Give the scenario a title.'),
  description: z.string().trim(),
  precondition: z.string().trim(),
  type: z.enum(['positive', 'negative']),
  priority: z.union([Priority, z.literal('')]),
  testData: TestDataRows,
});

type Props = { projectId: string; open: boolean; onClose: () => void; onSaved: () => void };

export function CreateScenarioDialog({ projectId, open, onClose, onSaved }: Props) {
  const requirements = useQuery(requirementsQuery(projectId));
  const approved = (requirements.data?.items ?? []).filter((item) => item.status === 'approved');
  const { form, onSubmit, error, busy } = useApiForm({
    schema: Form,
    defaultValues: { requirementId: '', title: '', description: '', precondition: '', type: 'positive', priority: '', testData: [] },
    submit: ({ priority, ...values }) => createScenario(projectId, { ...values, priority: priority || null, precondition: values.precondition || null }),
    onSuccess: () => { onClose(); onSaved(); },
  });
  const { errors } = form.formState;

  return (
    <Dialog open={open} onClose={onClose} title="Add scenario">
      <FormProvider {...form}>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormError message={error} />
          <Field label="Approved requirement" error={errors.requirementId?.message}>
            <Select {...form.register('requirementId')}>
              <option value="">Choose a requirement</option>
              {approved.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.title}</option>)}
            </Select>
          </Field>
          <Field label="Title" error={errors.title?.message}><Input {...form.register('title')} /></Field>
          <Field label="What this scenario checks"><Textarea rows={3} {...form.register('description')} /></Field>
          <Field label="Precondition"><Input {...form.register('precondition')} /></Field>
          <div className="grid gap-4 tablet:grid-cols-2">
            <Field label="Type"><Select {...form.register('type')}><option value="positive">Positive</option><option value="negative">Negative</option></Select></Field>
            <Field label="Priority"><Select {...form.register('priority')}><option value="">Not set</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></Select></Field>
          </div>
          <TestDataFields />
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" loading={busy} disabled={approved.length === 0}>Add scenario</Button></div>
        </form>
      </FormProvider>
    </Dialog>
  );
}
