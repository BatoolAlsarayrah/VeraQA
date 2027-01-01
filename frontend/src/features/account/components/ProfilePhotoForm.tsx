import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { Avatar } from '@/components/domain';
import { Button, Field, Input, useToast } from '@/components/ui';
import { useSession } from '@/hooks';

import { saveAvatar } from '../api';

export function ProfilePhotoForm() {
  const { user } = useSession();
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [photoVersion, setPhotoVersion] = useState(0);
  const update = useMutation({
    mutationFn: () => (file ? saveAvatar(file) : Promise.reject(new Error('Choose a photo.'))),
    onSuccess: () => {
      setFile(null);
      setPhotoVersion((version) => version + 1);
      toast('Profile photo updated');
    },
    onError: () => toast('Couldn’t update your photo. Choose a JPG, PNG or WebP under 2 MB.'),
  });

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (file) update.mutate();
      }}
    >
      <Avatar name={user.name} userId={user.id} photoVersion={photoVersion} size={40} />
      <Field
        label="Profile photo"
        help="JPG, PNG or WebP, up to 2 MB. New accounts must add one before registration."
        className="min-w-48 flex-1"
      >
        <Input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </Field>
      <Button type="submit" variant="primary" loading={update.isPending} disabled={!file}>
        Save photo
      </Button>
    </form>
  );
}
