import { type ReactNode, useId, useRef, useState } from 'react';

import { EvidenceChip } from '@/components/domain';
import { Button, Panel } from '@/components/ui';
import { errorMessage, HttpError } from '@/lib';
import { type Defect, EvidenceFile } from '@/types';

type Props = {
  defect: Defect;
  meId: string;
  change?: ReactNode;
  canAddEvidence: boolean;
  onAddEvidence: (file: File) => Promise<unknown>;
  onRemoveEvidence: (attachmentId: string) => Promise<void>;
};

function Block({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h3 className="text-label text-text">{label}</h3>
      {children}
    </div>
  );
}

export function DefectDetails({
  defect,
  meId,
  change,
  canAddEvidence,
  onAddEvidence,
  onRemoveEvidence,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const {
    description,
    priority,
    steps,
    expected,
    actual,
    environment,
    testData,
    assignee,
    reporter,
    evidence,
    source,
  } = defect;
  const note = source ? `attached in Run ${String(source.run.number)}` : undefined;

  async function addEvidence(file: File | undefined) {
    if (!file) return;

    const check = EvidenceFile.safeParse({ name: file.name, size: file.size });
    if (!check.success) {
      setUploadError(check.error.issues[0]?.message ?? 'This file can’t be used.');
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      await onAddEvidence(file);
    } catch (failure) {
      setUploadError(
        failure instanceof HttpError && failure.fields.file
          ? failure.fields.file
          : errorMessage(failure),
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <Panel title="Details" className="@container">
      <Block label="Description">
        <p dir="auto" className="text-body text-text">
          {description}
        </p>
      </Block>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-body-sm">
        <dt className="text-text-2">Priority</dt>
        <dd className="font-medium text-text">{priority}</dd>
      </dl>
      <Block label="Steps to reproduce">
        <ol className="list-inside list-decimal text-body text-text">
          {steps.map((step, index) => (
            <li key={index} dir="auto">
              {step}
            </li>
          ))}
        </ol>
      </Block>
      <div className="grid gap-x-8 gap-y-4 @min-[34rem]:grid-cols-2">
        <Block label="Expected">
          <p dir="auto" className="text-body text-text">
            {expected}
          </p>
        </Block>
        <Block label="Actual">
          <p dir="auto" className="text-body text-text">
            {actual}
          </p>
        </Block>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-6 gap-y-1.5 text-body-sm">
          <dt className="text-text-2">Environment</dt>
          <dd dir="auto" className="font-medium text-text">
            {environment}
          </dd>
          <dt className="text-text-2">Assigned developer</dt>
          <dd className="flex flex-wrap items-center gap-x-3 font-medium text-text">
            <span dir="auto">
              {assignee.id === meId ? `${assignee.name} (you)` : assignee.name}
            </span>
            {change}
          </dd>
          <dt className="text-text-2">Reported by</dt>
          <dd dir="auto" className="font-medium text-text">
            {reporter.name}
          </dd>
        </dl>
        {testData.length > 0 && (
          <div className="flex min-w-0 flex-col gap-1.5">
            <h3 className="text-body-sm text-text-2">Test data</h3>
            <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-body-sm">
              {testData.map((item) => (
                <div key={item.label} className="col-span-full grid grid-cols-subgrid">
                  <dt dir="auto" className="text-text-2">
                    {item.label}
                  </dt>
                  <dd dir="auto" className="font-medium break-words text-text">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-body-sm text-text-2">Evidence</h3>
            {canAddEvidence && (
              <>
                <input
                  ref={input}
                  type="file"
                  accept="image/png,image/jpeg,video/mp4,video/webm"
                  hidden
                  aria-label="Evidence file"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    void addEvidence(file);
                  }}
                />
                <Button
                  icon="plus"
                  loading={uploading}
                  aria-describedby={uploadError ? errorId : undefined}
                  onClick={() => input.current?.click()}
                >
                  {evidence.length > 0 ? 'Add more evidence' : 'Add evidence'}
                </Button>
              </>
            )}
          </div>
          {evidence.length > 0 ? (
            <ul aria-label={`Evidence for ${defect.id}`} className="flex max-w-80 flex-col gap-2">
              {evidence.map((file) => (
                <EvidenceChip
                  key={file.id}
                  file={file}
                  {...(note && { note })}
                  {...(canAddEvidence && {
                    onRemove: () => onRemoveEvidence(file.id),
                    confirmRemove: true,
                  })}
                />
              ))}
            </ul>
          ) : (
            <p className="text-body-sm text-text-3">No evidence attached yet.</p>
          )}
          {canAddEvidence && (
            <p className="text-caption text-text-3">PNG/JPG up to 10 MB; MP4/WebM up to 50 MB.</p>
          )}
          {uploadError && (
            <p id={errorId} role="alert" className="text-body-sm text-bad">
              {uploadError}
            </p>
          )}
        </div>
      </div>
    </Panel>
  );
}
