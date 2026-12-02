import { Button } from '@/components/ui';
import { fileSize } from '@/lib';

const kinds: Record<string, string> = { pdf: 'PDF', docx: 'DOC', txt: 'TXT' };

type Props = {
  file: File;
  onRemove: () => void;
};

export function FileCard({ file, onRemove }: Props) {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';

  return (
    <li className="flex animate-settle items-center gap-3 rounded-control border border-border bg-surface p-3 transition-theme tablet:gap-4 tablet:px-4">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-sm bg-subtle text-caption font-semibold text-text-2"
      >
        {kinds[extension] ?? extension.toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold text-text">{file.name}</span>
        <span className="text-caption text-text-2 tabular-nums">{fileSize(file.size)}</span>
      </span>
      <Button size="sm" onClick={onRemove} aria-label={`Remove ${file.name}`}>
        Remove
      </Button>
    </li>
  );
}
