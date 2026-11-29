import { Button, Field, FormError, Input, useToast } from '@/components/ui';
import { useApiForm, useSession } from '@/hooks';
import { ProfileInput } from '@/types';

import { saveProfile } from '../api';

export function ProfileForm() {
  const { user } = useSession();
  const toast = useToast();
  const { form, onSubmit, error, busy } = useApiForm({
    schema: ProfileInput,
    defaultValues: { firstName: user.firstName, lastName: user.lastName, email: user.email },
    submit: saveProfile,
    onSuccess: () => toast('Profile saved'),
  });
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={error} />
      <div className="grid grid-cols-2 gap-3.5">
        <Field label="First name" error={errors.firstName?.message}>
          <Input autoComplete="given-name" {...form.register('firstName')} />
        </Field>
        <Field label="Last name" error={errors.lastName?.message}>
          <Input autoComplete="family-name" {...form.register('lastName')} />
        </Field>
      </div>
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" spellCheck={false} {...form.register('email')} />
      </Field>
      <Button type="submit" variant="primary" loading={busy} className="self-start">
        Save profile
      </Button>
    </form>
  );
}
