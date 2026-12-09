import { useId, useRef, useState } from 'react';

import { EvidenceChip } from '@/components/domain';
import { Button, useToast } from '@/components/ui';
import { errorMessage, HttpError } from '@/lib';
import { type Attachment, EvidenceFile, type RunTest } from '@/types';

import { attachEvidence, removeLater } from '../api';

type Props = {
  projectId: string;
  test: RunTest;
  active: boolean;
};

export function Evidence({ projectId, test, active }: Props) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const errorId = useId();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { number } = test.run;
  const { id } = test.testCase;

  async function attach(file: File) {
    setError(null);
    const check = EvidenceFile.safeParse({ name: file.name, size: file.size });
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? 'This file can’t be used.');
      return;
    }
    setAdding(true);
    try {
      await attachEvidence(projectId, number, id, file);
      toast('Screenshot attached');
    } catch (failure) {
      setError(
        failure instanceof HttpError && failure.fields.file
          ? failure.fields.file
          : errorMessage(failure),
      );
    } finally {
      setAdding(false);
    }
  }

  function remove(file: Attachment) {
    setError(null);
    const failed = (failure: unknown) => setError(errorMessage(failure));
    let close: () => void = () => undefined;
    // Once the DELETE goes out early, Undo can't bring the file back, so the toast goes too.
    const pending = removeLater(projectId, number, id, file, (sending) => {
      close();
      sending.catch(failed);
    });
    heading.current?.focus();
    close = toast(`${file.name} removed`, {
      undo: pending.undo,
      onClose: () => {
        pending.send().catch(failed);
      },
    });
  }

  if (!active && test.evidence.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h3 ref={heading} tabIndex={-1} className="text-body-strong text-text outline-none">
        Evidence
      </h3>
      {test.evidence.length > 0 && (
        <ul aria-label={`Evidence for ${id}`} className="flex flex-col gap-2">
          {test.evidence.map((file) => (
            <EvidenceChip
              key={file.id}
              file={file}
              onRemove={active ? () => remove(file) : undefined}
            />
          ))}
        </ul>
      )}
      {active && (
        <>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg"
            hidden
            aria-label="Screenshot"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void attach(file);
            }}
          />
          <Button
            icon="plus"
            loading={adding}
            aria-describedby={error ? errorId : undefined}
            onClick={() => input.current?.click()}
            className="justify-start"
          >
            {test.evidence.length > 0 ? 'Attach another screenshot' : 'Attach a screenshot'}
          </Button>
          <p className="text-caption text-text-3">PNG or JPG, up to 10 MB.</p>
        </>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-body-sm text-bad">
          {error}
        </p>
      )}
    </section>
  );
}
