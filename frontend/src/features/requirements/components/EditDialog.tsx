import { Button, Dialog, Field, FormError, Input, Select, Textarea } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { type Requirement, RequirementInput } from '@/types';

import { editRequirement } from '../api';

type Props = {
  projectId: string;
  requirement: Requirement;
  open: boolean;
  onClose: () => void;
  onSaved: (requirement: Requirement) => void;
};

export function EditDialog({ projectId, requirement, open, onClose, onSaved }: Props) {
  const { id, title, text, section, type } = requirement;
  const { form, onSubmit, error, busy } = useApiForm({
    schema: RequirementInput,
    defaultValues: { title, text, section: section ?? '', type },
    submit: (values) =>
      editRequirement(projectId, id, { ...values, section: values.section || null }),
    onSuccess: onSaved,
  });
  const { errors } = form.formState;

  return (
    <Dialog open={open} onClose={onClose} title={`Edit ${id}`}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={error} />
        <Field label="Title" help="Used for this ID on every screen." error={errors.title?.message}>
          <Input {...form.register('title')} />
        </Field>
        <Field label="Requirement text" error={errors.text?.message}>
          <Textarea rows={4} {...form.register('text')} />
        </Field>
        <div className="grid gap-4 tablet:grid-cols-2">
          <Field label="Section" optional>
            <Input {...form.register('section')} />
          </Field>
          <Field label="Type">
            <Select {...form.register('type')}>
              <option value="functional">Functional</option>
              <option value="non-functional">Non-functional</option>
            </Select>
          </Field>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            Save changes
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
