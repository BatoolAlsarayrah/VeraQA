import { useState } from 'react';

import { Button, ConfirmDialog, Dialog } from '@/components/ui';
import { errorMessage, fileSize } from '@/lib';
import type { Attachment } from '@/types';

type Props = {
  file: Attachment;
  note?: string;
  onRemove?: () => void | Promise<void>;
  confirmRemove?: boolean;
};

const kind = (type: string) => {
  switch (type) {
    case 'image/jpeg':
      return 'JPG';
    case 'image/png':
      return 'PNG';
    case 'video/mp4':
      return 'MP4';
    case 'video/webm':
      return 'WEBM';
    default:
      return 'FILE';
  }
};

function Name({ file }: { file: Attachment }) {
  return file.url ? (
    <a
      href={file.url}
      target="_blank"
      rel="noreferrer"
      title={file.name}
      dir="auto"
      className="min-w-0 flex-1 truncate text-body-sm font-medium text-text no-underline hover:underline"
    >
      {file.name}
    </a>
  ) : (
    <span
      title={file.name}
      dir="auto"
      className="min-w-0 flex-1 truncate text-body-sm font-medium text-text"
    >
      {file.name}
    </span>
  );
}

export function EvidenceChip({ file, note, onRemove, confirmRemove = false }: Props) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');
  const canPreview = Boolean(file.url) && (isImage || isVideo);

  async function remove() {
    if (!onRemove) return;
    setRemoveError(null);
    setRemoving(true);
    try {
      await onRemove();
      setRemoveOpen(false);
    } catch (failure) {
      setRemoveError(errorMessage(failure));
    } finally {
      setRemoving(false);
    }
  }

  return (
    <li className="flex min-h-10 min-w-0 animate-settle items-center gap-2.5 rounded-control border border-border-2 bg-surface py-1.5 pr-1.5 pl-2 transition-theme">
      {canPreview ? (
        <button
          type="button"
          aria-label={`Preview ${file.name}`}
          onClick={() => setPreviewOpen(true)}
          className="grid h-7 w-10 shrink-0 place-items-center overflow-hidden rounded-sm bg-neutral-bg outline-offset-2 outline-primary focus-visible:outline-2"
        >
          {isImage ? (
            <img src={file.url ?? undefined} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-caption font-bold tracking-wide text-text-2">
              {kind(file.type)}
            </span>
          )}
        </button>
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
          onClick={() => {
            if (confirmRemove) {
              setRemoveError(null);
              setRemoveOpen(true);
            } else {
              void remove();
            }
          }}
        />
      )}
      {canPreview && (
        <Dialog
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title="Evidence"
          size="wide"
          actions={
            <Button size="sm" onClick={() => setPreviewOpen(false)}>
              Close
            </Button>
          }
        >
          <figure className="flex flex-col items-center gap-2">
            {isVideo ? (
              // Uploaded media may contain its own captions; separate caption tracks are not part of the attachment contract.
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video
                controls
                playsInline
                preload="metadata"
                aria-label={file.name}
                className="max-h-[75dvh] max-w-full rounded-sm bg-rail"
              >
                <source src={file.url ?? undefined} type={file.type} />
                Your browser does not support this video format.
              </video>
            ) : (
              <img
                src={file.url ?? undefined}
                alt={file.name}
                className="max-h-[75dvh] max-w-full rounded-sm object-contain"
              />
            )}
            <figcaption dir="auto" className="text-caption text-text-2">
              {file.name}
            </figcaption>
          </figure>
        </Dialog>
      )}
      {confirmRemove && (
        <ConfirmDialog
          open={removeOpen}
          onClose={() => {
            setRemoveOpen(false);
            setRemoveError(null);
          }}
          title="Delete evidence?"
          confirmLabel="Delete evidence"
          variant="danger-fill"
          loading={removing}
          onConfirm={() => void remove()}
        >
          <div className="flex flex-col gap-2">
            <p className="text-body-sm text-text-2">
              Delete{' '}
              <span dir="auto" className="font-medium text-text">
                {file.name}
              </span>{' '}
              from this defect? This can’t be undone.
            </p>
            {removeError && (
              <p role="alert" className="text-body-sm text-bad">
                {removeError}
              </p>
            )}
          </div>
        </ConfirmDialog>
      )}
    </li>
  );
}
