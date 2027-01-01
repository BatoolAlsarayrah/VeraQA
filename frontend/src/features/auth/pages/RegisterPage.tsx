import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';

import { PageHeader } from '@/components/layout';
import { Button, Field, FormError, Input, PasswordInput } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { paths } from '@/lib';
import { RegisterInput } from '@/types';

import { register } from '../api';

const rules = 'At least 8 characters, with a number.';
const RegisterForm = RegisterInput.extend({
  avatar: z
    .file('Choose a profile photo.')
    .max(2 * 1024 * 1024, 'Choose an image smaller than 2 MB.')
    .mime(['image/jpeg', 'image/png', 'image/webp'], 'Use a JPG, PNG or WebP image.'),
});

export function RegisterPage() {
  const navigate = useNavigate();
  const { form, onSubmit, error, busy } = useApiForm({
    schema: RegisterForm,
    defaultValues: { firstName: '', lastName: '', email: '', password: '', avatar: undefined },
    submit: register,
    onSuccess: () => navigate(paths.projects, { replace: true }),
  });
  const { errors } = form.formState;
  const avatar = form.watch('avatar');
  const previewRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!avatar) return;
    const url = URL.createObjectURL(avatar);
    if (previewRef.current) previewRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  return (
    <>
      <PageHeader
        title="Create your account"
        lede="It takes a minute. You can invite your team later."
      />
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
        <Field label="Work email" error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="name@company.com"
            {...form.register('email')}
          />
        </Field>
        <Field
          label="Password"
          error={errors.password?.message}
          help={errors.password ? undefined : rules}
        >
          <PasswordInput autoComplete="new-password" {...form.register('password')} />
        </Field>
        <Field
          label="Profile photo"
          error={errors.avatar?.message}
          help="Required. JPG, PNG or WebP, up to 2 MB. Your teammates will see it beside your name."
        >
          <div className="flex flex-wrap items-center gap-3 rounded-inner border border-border bg-canvas p-3">
            {avatar ? (
              <img
                ref={previewRef}
                alt="Profile preview"
                className="size-14 rounded-full object-cover"
              />
            ) : (
              <span className="grid size-14 place-items-center rounded-full bg-subtle text-title text-text-2">
                +
              </span>
            )}
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Profile photo"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) form.setValue('avatar', file, { shouldDirty: true, shouldValidate: true });
              }}
            />
          </div>
        </Field>
        <Button type="submit" variant="primary" size="lg" loading={busy} className="w-full">
          Create account
        </Button>
      </form>
      <p className="text-body-sm text-text-2">
        Already have an account? <Link to={paths.signin}>Sign in</Link>
      </p>
    </>
  );
}
