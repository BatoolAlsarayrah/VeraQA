import { useEffect, useRef } from 'react';

import { ProjectAvatar } from '@/components/domain';
import { Field, Input } from '@/components/ui';

type Props = {
  projectId: string;
  name: string;
  file: File | null;
  error?: string;
  onFileChange: (file: File | null) => void;
  onErrorChange: (error: string | undefined) => void;
};

export function ProjectImageForm({ projectId, name, file, error, onFileChange, onErrorChange }: Props) {
  const previewRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (previewRef.current) previewRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(next: File | undefined) {
    onErrorChange(undefined);
    if (!next) {
      onFileChange(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type)) {
      onFileChange(null);
      onErrorChange('Use a JPG, PNG or WebP image.');
      return;
    }
    if (next.size > 5 * 1024 * 1024) {
      onFileChange(null);
      onErrorChange('Choose an image smaller than 5 MB.');
      return;
    }
    onFileChange(next);
  }

  return (
    <Field
      label="Project image"
      help="JPG, PNG or WebP, up to 5 MB. It appears beside the project name for all members."
      error={error}
    >
      <div className="flex items-center gap-2">
        {file ? (
          <img ref={previewRef} alt="Selected project artwork" className="size-8 shrink-0 rounded-lg border border-border object-cover" />
        ) : (
          <ProjectAvatar projectId={projectId} name={name} size={32} />
        )}
        <Input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => choose(event.target.files?.[0])}
        />
      </div>
    </Field>
  );
}
