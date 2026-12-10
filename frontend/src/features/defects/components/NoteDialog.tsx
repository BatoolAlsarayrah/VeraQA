import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button, Dialog, Field, Textarea } from '@/components/ui';

import type { Ask } from '../moves';

type Props = {
  ask: Ask | null;
  onCancel: () => void;
  onConfirm: (note: string) => void;
};

export function NoteDialog({ ask, onCancel, onConfirm }: Props) {
  const schema = z.object({
    note: z
      .string()
      .trim()
      .min(1, ask?.empty ?? ''),
  });
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { note: '' } });

  const close = () => {
    form.reset();
    onCancel();
  };
  const submit = form.handleSubmit(({ note }) => {
    form.reset();
    onConfirm(note);
  });

  return (
    <Dialog open={ask !== null} onClose={close} title={ask?.title}>
      <form onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-4">
        <p className="-mt-2 text-body-sm">{ask?.lede}</p>
        <Field label={ask?.label ?? ''} error={form.formState.errors.note?.message}>
          <Textarea rows={3} {...form.register('note')} />
        </Field>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant={ask?.danger ? 'danger' : 'primary'}>
            {ask?.confirm}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
