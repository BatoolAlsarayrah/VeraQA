import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { FormError } from '@/components/ui/FormError';
import { Textarea } from '@/components/ui/Textarea';
import { useApiForm } from '@/hooks/useApiForm';
import { ReasonInput } from '@/types';

type Props<T> = {
  id: string;
  noun: string;
  open: boolean;
  onClose: () => void;
  reject: (reason: string) => Promise<T>;
  onRejected: (item: T) => void;
};

export function RejectDialog<T>({ id, noun, open, onClose, reject, onRejected }: Props<T>) {
  const { form, onSubmit, error, busy } = useApiForm({
    schema: ReasonInput,
    defaultValues: { reason: '' },
    submit: ({ reason }) => reject(reason),
    onSuccess: (item) => {
      form.reset();
      onRejected(item);
    },
  });

  return (
    <Dialog open={open} onClose={onClose} title={`Reject ${id}`} size="sm">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={error} />
        <Field
          label="Reason"
          help={`Say why, so it can be fixed or dropped. The reason is kept with the ${noun}.`}
          error={form.formState.errors.reason?.message}
        >
          <Textarea rows={3} {...form.register('reason')} />
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="danger-fill" loading={busy}>
            {`Reject ${noun}`}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
