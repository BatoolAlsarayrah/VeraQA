import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui';
import { SrsFile } from '@/types';

import { uploadSrs } from '../api';
import { FileCard } from './FileCard';
import { FileDrop } from './FileDrop';
import { StartError } from './StartError';

type Props = {
  projectId: string;
  onStarted: () => void;
};

const same = (a: File, b: File) => a.name === b.name && a.size === b.size;

export function UploadForm({ projectId, onStarted }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const upload = useMutation({
    mutationFn: () => uploadSrs(projectId, files),
    onSuccess: onStarted,
  });

  function add(picked: File[]) {
    const rejected: string[] = [];
    const fresh = picked.filter((file) => {
      const check = SrsFile.safeParse({ name: file.name, size: file.size });
      if (!check.success) rejected.push(`${file.name}: ${check.error.issues[0]?.message ?? ''}`);
      return check.success && !files.some((kept) => same(kept, file));
    });
    setProblems(rejected);
    setFiles((current) => [...current, ...fresh]);
    upload.reset();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!files.length) {
      setProblems(['Choose a file first, or switch to Write them in.']);
      return;
    }
    setProblems([]);
    upload.mutate();
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {files.length > 0 && (
        <ul aria-label="Files to analyze" className="flex flex-col gap-2.5">
          {files.map((file) => (
            <FileCard
              key={`${file.name}-${String(file.size)}`}
              file={file}
              onRemove={() => setFiles((current) => current.filter((kept) => kept !== file))}
            />
          ))}
        </ul>
      )}
      <FileDrop empty={!files.length} onFiles={add} />
      <div role="alert" className={problems.length ? 'flex flex-col gap-1' : 'hidden'}>
        {problems.map((problem) => (
          <p key={problem} className="text-body-sm text-bad">
            {problem}
          </p>
        ))}
      </div>
      <StartError projectId={projectId} error={upload.error} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="min-w-0 flex-1 basis-64 text-body-sm text-text-2">
          PDF, DOCX or TXT, up to 10 MB each. The files are analyzed together.
        </p>
        <Button type="submit" variant="ai" loading={upload.isPending} className="max-tablet:w-full">
          {files.length > 1 ? `Analyze ${String(files.length)} files with AI` : 'Analyze with AI'}
        </Button>
      </div>
    </form>
  );
}
