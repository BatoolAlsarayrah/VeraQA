import { Button, Dialog, Field, FormError, Input } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { type Requirement, RequirementTitleInput } from '@/types';

import { updateRequirementTitle } from '../api';

type Props = {
  projectId: string;
  requirement: Requirement;
  open: boolean;
  onClose: () => void;
  onSaved: (requirement: Requirement) => void;
};

export function TitleDialog({ projectId, requirement, open, onClose, onSaved }: Props) {
  const { id, title } = requirement;
  const { form, onSubmit, error, busy } = useApiForm({
    schema: RequirementTitleInput,
    defaultValues: { title },
    submit: (values) => updateRequirementTitle(projectId, id, values.title),
    onSuccess: onSaved,
  });
  const { errors } = form.formState;

  return (
    <Dialog open={open} onClose={onClose} title={`Edit title for ${id}`}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <p className="text-body-sm text-text-2">
          Only the title changes. The requirement status and its scenarios stay the same.
        </p>
        <FormError message={error} />
        <Field label="Title" help="Used for this ID on every screen." error={errors.title?.message}>
          <Input {...form.register('title')} maxLength={255} />
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            Save title
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
