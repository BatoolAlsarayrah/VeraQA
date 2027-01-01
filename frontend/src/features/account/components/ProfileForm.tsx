import { useEffect, useRef, useState } from 'react';

import { Avatar } from '@/components/domain';
import { Button, Field, FormError, Input, useToast } from '@/components/ui';
import { useApiForm, useSession } from '@/hooks';
import { ProfileInput } from '@/types';

import { saveAvatar, saveProfile } from '../api';

export function ProfileForm() {
  const { user } = useSession();
  const toast = useToast();
  const [photo, setPhoto] = useState<File | null>(null);
  const previewRef = useRef<HTMLImageElement>(null);
  const { form, onSubmit, error, busy } = useApiForm({
    schema: ProfileInput,
    defaultValues: { firstName: user.firstName, lastName: user.lastName, email: user.email },
    submit: async (values) => {
      if (photo) await saveAvatar(photo);
      return saveProfile(values);
    },
    onSuccess: () => {
      setPhoto(null);
      toast('Profile saved');
    },
  });
  const { errors } = form.formState;

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    if (previewRef.current) previewRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto flex w-full max-w-128 flex-col gap-4">
      <FormError message={error} />
      <div className="flex flex-wrap items-center gap-3 rounded-inner border border-border bg-canvas p-3">
        {photo ? (
          <img ref={previewRef} alt="Profile preview" className="size-14 rounded-full object-cover" />
        ) : (
          <Avatar name={user.name} userId={user.id} size={40} />
        )}
        <div className="min-w-48 flex-1">
          <p className="text-label text-text">Profile photo</p>
          <p className="mt-0.5 text-caption text-text-2">JPG, PNG or WebP, up to 2 MB.</p>
        </div>
        <label
          htmlFor="profile-photo"
          className="inline-flex min-h-10 cursor-pointer items-center rounded-control border border-border bg-surface px-3 text-body-sm font-semibold text-text shadow-ledge-secondary hover:bg-subtle focus-within:outline-2 focus-within:outline-focus"
        >
          Choose image
        </label>
        <input
          id="profile-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
        />
      </div>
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
