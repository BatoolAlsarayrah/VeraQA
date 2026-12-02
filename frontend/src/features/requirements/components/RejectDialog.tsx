import { Button, Dialog, Field, FormError, Textarea } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { ReasonInput, type Requirement } from '@/types';

import { reject } from '../api';

type Props = {
  projectId: string;
  id: string;
  open: boolean;
  onClose: () => void;
  onRejected: (requirement: Requirement) => void;
};

export function RejectDialog({ projectId, id, open, onClose, onRejected }: Props) {
  const { form, onSubmit, error, busy } = useApiForm({
    schema: ReasonInput,
    defaultValues: { reason: '' },
    submit: ({ reason }) => reject(projectId, id, reason),
    onSuccess: (requirement) => {
      form.reset();
      onRejected(requirement);
    },
  });

  return (
    <Dialog open={open} onClose={onClose} title={`Reject ${id}`} size="sm">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={error} />
        <Field
          label="Reason"
          help="Say why, so it can be fixed or dropped. The reason is kept with the requirement."
          error={form.formState.errors.reason?.message}
        >
          <Textarea rows={3} {...form.register('reason')} />
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="danger-fill" loading={busy}>
            Reject requirement
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
