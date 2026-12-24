import { useId, useRef } from 'react';

import { EvidenceChip } from '@/components/domain';
import { Button } from '@/components/ui';

import type { Screenshots as Props } from '../useScreenshots';

export function Screenshots({ shots, error, add, remove }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLElement>(null);
  const errorId = useId();

  return (
    <section ref={area} className="flex min-w-0 flex-col gap-2">
      <h3 className="text-label text-text">Evidence</h3>
      {shots.length > 0 && (
        <ul aria-label="Evidence on the defect" className="flex flex-col gap-2">
          {shots.map(({ key, file, attachment }) => (
            <EvidenceChip
              key={key}
              file={
                attachment ?? {
                  id: key,
                  name: file.name,
                  size: file.size,
                  type: file.type,
                  url: null,
                }
              }
              {...(!attachment && { note: 'uploading' })}
              onRemove={() => {
                remove(key);
                area.current?.querySelector<HTMLElement>('[data-attach]')?.focus();
              }}
            />
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,video/mp4,video/webm"
        multiple
        hidden
        aria-label="Evidence file"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = '';
          add(files);
        }}
      />
      <Button
        data-attach
        icon="plus"
        aria-describedby={error ? errorId : undefined}
        onClick={() => input.current?.click()}
        className="justify-start"
      >
        {shots.length > 0 ? 'Attach more evidence' : 'Attach evidence'}
      </Button>
      <p className="text-caption text-text-3">PNG/JPG up to 10 MB; MP4/WebM up to 50 MB each.</p>
      {error && (
        <p id={errorId} role="alert" className="text-body-sm text-bad">
          {error}
        </p>
      )}
    </section>
  );
}
