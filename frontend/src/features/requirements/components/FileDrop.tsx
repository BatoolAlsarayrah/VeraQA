import { type DragEvent, useRef, useState } from 'react';

import { Button } from '@/components/ui';
import { cn } from '@/lib';

type Props = {
  empty: boolean;
  onFiles: (files: File[]) => void;
};

export function FileDrop({ empty, onFiles }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setOver(false);
    onFiles([...event.dataTransfer.files]);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={cn(
        'rounded-control transition-colors',
        empty &&
          'flex flex-col items-center gap-3 border border-dashed border-border-2 px-4 py-8 text-center',
        over && 'bg-sel outline-2 outline-offset-2 outline-primary',
      )}
    >
      {empty && (
        <p className="text-text-2">Drop the SRS here, or choose the files from your computer.</p>
      )}
      <input
        ref={input}
        type="file"
        multiple
        accept=".pdf,.docx,.txt"
        hidden
        aria-label="SRS files"
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          event.target.value = '';
        }}
      />
      <Button
        icon="plus"
        onClick={() => input.current?.click()}
        className={empty ? undefined : 'w-full'}
      >
        {empty ? 'Choose files' : 'Add another file'}
      </Button>
    </div>
  );
}
