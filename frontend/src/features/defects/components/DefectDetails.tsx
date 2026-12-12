import type { ReactNode } from 'react';

import { EvidenceChip } from '@/components/domain';
import { Panel } from '@/components/ui';
import type { Defect } from '@/types';

type Props = {
  defect: Defect;
  meId: string;
  change?: ReactNode;
};

function Block({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h3 className="text-label text-text">{label}</h3>
      {children}
    </div>
  );
}

export function DefectDetails({ defect, meId, change }: Props) {
  const { steps, expected, actual, environment, testData, assignee, reporter, evidence, source } =
    defect;
  const note = source ? `attached in Run ${String(source.run.number)}` : undefined;

  return (
    <Panel title="Details" className="@container">
      <Block label="Steps to reproduce">
        <ol className="list-inside list-decimal text-body text-text">
          {steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </Block>
      <div className="grid gap-x-8 gap-y-4 @min-[34rem]:grid-cols-2">
        <Block label="Expected">
          <p className="text-body text-text">{expected}</p>
        </Block>
        <Block label="Actual">
          <p className="text-body text-text">{actual}</p>
        </Block>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-6 gap-y-1.5 text-body-sm">
          <dt className="text-text-2">Environment</dt>
          <dd className="font-medium text-text">{environment}</dd>
          <dt className="text-text-2">Assigned developer</dt>
          <dd className="flex flex-wrap items-center gap-x-3 font-medium text-text">
            {assignee.id === meId ? `${assignee.name} (you)` : assignee.name}
            {change}
          </dd>
          <dt className="text-text-2">Reported by</dt>
          <dd className="font-medium text-text">{reporter.name}</dd>
        </dl>
        {testData.length > 0 && (
          <div className="flex min-w-0 flex-col gap-1.5">
            <h3 className="text-body-sm text-text-2">Test data</h3>
            <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-body-sm">
              {testData.map((item) => (
                <div key={item.label} className="col-span-full grid grid-cols-subgrid">
                  <dt className="text-text-2">{item.label}</dt>
                  <dd className="font-medium break-words text-text">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {evidence.length > 0 && (
          <div className="flex min-w-0 flex-col gap-1.5">
            <h3 className="text-body-sm text-text-2">Evidence</h3>
            <ul aria-label={`Evidence for ${defect.id}`} className="flex max-w-80 flex-col gap-2">
              {evidence.map((file) => (
                <EvidenceChip key={file.id} file={file} {...(note && { note })} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </Panel>
  );
}
