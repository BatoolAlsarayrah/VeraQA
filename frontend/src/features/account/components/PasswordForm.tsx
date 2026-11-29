import { Button, Field, FormError, PasswordInput, useToast } from '@/components/ui';
import { useApiForm } from '@/hooks';

import { changePassword } from '../api';
import { PasswordForm as Schema } from '../types';

export function PasswordForm() {
  const toast = useToast();
  const { form, onSubmit, error, busy } = useApiForm({
    schema: Schema,
    defaultValues: { current: '', next: '', confirm: '' },
    submit: ({ current, next }) => changePassword({ current, next }),
    onSuccess: () => {
      form.reset();
      toast('Password updated');
    },
  });
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={error} />
      <Field label="Current password" error={errors.current?.message}>
        <PasswordInput autoComplete="current-password" {...form.register('current')} />
      </Field>
      <div className="grid gap-3.5 tablet:grid-cols-2">
        <Field
          label="New password"
          error={errors.next?.message}
          help={errors.next ? undefined : 'At least 8 characters, with a number.'}
        >
          <PasswordInput autoComplete="new-password" {...form.register('next')} />
        </Field>
        <Field label="Confirm password" error={errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" {...form.register('confirm')} />
        </Field>
      </div>
      <Button type="submit" variant="primary" loading={busy} className="self-start">
        Update password
      </Button>
    </form>
  );
}
