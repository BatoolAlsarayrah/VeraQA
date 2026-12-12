import { Button } from '@/components/ui/Button';
import { fileSize } from '@/lib';
import type { Attachment } from '@/types';

type Props = {
  file: Attachment;
  note?: string;
  onRemove?: () => void;
};

const kind = (type: string) => (type === 'image/jpeg' ? 'JPG' : 'PNG');

function Name({ file }: { file: Attachment }) {
  return file.url ? (
    <a
      href={file.url}
      target="_blank"
      rel="noreferrer"
      title={file.name}
      className="min-w-0 flex-1 truncate text-body-sm font-medium text-text no-underline hover:underline"
    >
      {file.name}
    </a>
  ) : (
    <span title={file.name} className="min-w-0 flex-1 truncate text-body-sm font-medium text-text">
      {file.name}
    </span>
  );
}

export function EvidenceChip({ file, note, onRemove }: Props) {
  return (
    <li className="flex min-h-10 min-w-0 animate-settle items-center gap-2.5 rounded-control border border-border-2 bg-surface py-1.5 pr-1.5 pl-2 transition-theme">
      {file.url ? (
        <img
          src={file.url}
          alt=""
          className="h-7 w-10 shrink-0 animate-fade-in rounded-sm bg-subtle object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid h-6 w-9 shrink-0 place-items-center rounded-sm bg-neutral-bg text-caption font-bold text-text-2"
        >
          {kind(file.type)}
        </span>
      )}
      {note ? (
        <span className="flex min-w-0 flex-1 flex-col">
          <Name file={file} />
          <span className="text-caption text-text-2">{`${fileSize(file.size)}, ${note}`}</span>
        </span>
      ) : (
        <>
          <Name file={file} />
          <span className="shrink-0 text-caption text-text-3 tabular-nums">
            {fileSize(file.size)}
          </span>
        </>
      )}
      {onRemove && (
        <Button
          size="sm"
          variant="ghost"
          icon="x"
          aria-label={`Remove ${file.name}`}
          onClick={onRemove}
        />
      )}
    </li>
  );
}
