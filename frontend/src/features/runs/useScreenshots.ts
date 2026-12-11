import { useRef, useState } from 'react';

import { attach } from '@/features/defects';
import { errorMessage, HttpError } from '@/lib';
import { type Attachment, ScreenshotFile } from '@/types';

export type Shot = {
  key: string;
  file: File;
  attachment: Attachment | null;
  upload: Promise<unknown>;
};

export type Screenshots = ReturnType<typeof useScreenshots>;

// Each screenshot uploads as soon as it's attached; the report then sends only the ids. Removing
// one just leaves it out, since an upload no report links to is the server's to clean up.
export function useScreenshots(projectId: string) {
  const list = useRef<Shot[]>([]);
  const [shots, setShots] = useState<Shot[]>([]);
  const [error, setError] = useState<string | null>(null);

  function update(change: (current: Shot[]) => Shot[]) {
    list.current = change(list.current);
    setShots(list.current);
  }

  function add(files: File[]) {
    setError(null);
    for (const file of files) {
      const check = ScreenshotFile.safeParse({ name: file.name, size: file.size });
      if (!check.success) {
        setError(`${file.name}: ${check.error.issues[0]?.message ?? 'This file can’t be used.'}`);
        continue;
      }
      const key = crypto.randomUUID();
      const upload = attach(projectId, file).then(
        (attachment) =>
          update((current) =>
            current.map((shot) => (shot.key === key ? { ...shot, attachment } : shot)),
          ),
        (failure: unknown) => {
          update((current) => current.filter((shot) => shot.key !== key));
          const text =
            failure instanceof HttpError && failure.fields.file
              ? failure.fields.file
              : errorMessage(failure);
          setError(`${file.name}: ${text}`);
        },
      );
      update((current) => [...current, { key, file, attachment: null, upload }]);
    }
  }

  function remove(key: string) {
    setError(null);
    update((current) => current.filter((shot) => shot.key !== key));
  }

  // Report defect waits for uploads still on their way, then sends what's still in the dialog.
  async function ids() {
    await Promise.all(list.current.map((shot) => shot.upload));
    return list.current.flatMap((shot) => (shot.attachment ? [shot.attachment.id] : []));
  }

  return { shots, error, add, remove, ids };
}
