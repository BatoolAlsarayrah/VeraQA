import { useState } from 'react';

import { Field, Input, Panel, Select, Textarea } from '@/components/ui';
import type { ReportPeriod } from '@/types';

import { loadReportContext, type ReportContext,saveReportContext } from '../report-context';

type Props = {
  projectId: string;
  period: ReportPeriod;
  periodLabel: string;
  onContextChange: (context: ReportContext) => void;
};

function TextEntry({
  label,
  value,
  onChange,
  optional = true,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
  rows?: number;
}) {
  return (
    <Field label={label} optional={optional}>
      <Textarea
        required={!optional}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function ReportContextForm({ projectId, period, periodLabel, onContextChange }: Props) {
  const [context, setContext] = useState<ReportContext>(() => {
    const saved = loadReportContext(projectId, period);
    return { ...saved, period: saved.period || periodLabel };
  });
  const [saved, setSaved] = useState(false);

  function update<K extends keyof ReportContext>(key: K, value: ReportContext[K]) {
    const next = { ...context, [key]: value };
    setContext(next);
    saveReportContext(projectId, period, next);
    onContextChange(next);
    setSaved(true);
  }

  return (
    <div className="flex flex-col gap-5">
      <Panel title="Report details" description="These details can be edited before downloading the PDF.">
        <div className="grid gap-4 tablet:grid-cols-2">
          <Field label="Report date">
            <Input
              required
              type="date"
              value={context.reportDate}
              onChange={(event) => update('reportDate', event.target.value)}
            />
          </Field>
          <Field label="Release / version">
            <Input required value={context.release} onChange={(event) => update('release', event.target.value)} />
          </Field>
          <Field label="Environment">
            <Input required value={context.environment} onChange={(event) => update('environment', event.target.value)} />
          </Field>
          <Field label="Testing period">
            <Input required value={context.period} onChange={(event) => update('period', event.target.value)} />
          </Field>
          <Field label="Prepared by">
            <Input required value={context.preparedBy} onChange={(event) => update('preparedBy', event.target.value)} />
          </Field>
        </div>
      </Panel>

      <Panel title="Scope">
        <div className="grid gap-4 tablet:grid-cols-2">
          <TextEntry label="In-scope" value={context.inScope} onChange={(value) => update('inScope', value)} />
          <TextEntry label="Out-of-scope" value={context.outOfScope} onChange={(value) => update('outOfScope', value)} />
        </div>
      </Panel>

      <Panel title="Risks & recommendation">
        <TextEntry
          label="Risks & blockers"
          value={context.risksAndBlockers}
          onChange={(value) => update('risksAndBlockers', value)}
        />
        <div className="grid gap-4 tablet:grid-cols-2">
          <Field label="QA recommendation">
            <Select
              value={context.recommendation}
              onChange={(event) => update('recommendation', event.target.value as ReportContext['recommendation'])}
            >
              <option value="pending">Not decided</option>
              <option value="go">Go</option>
              <option value="go-with-risks">Go with risks</option>
              <option value="no-go">No-Go</option>
            </Select>
          </Field>
          <Field label="Signed off by" optional>
            <Input value={context.signedOffBy} onChange={(event) => update('signedOffBy', event.target.value)} />
          </Field>
          <div className="tablet:col-span-2">
            <TextEntry
              label="Recommendation details"
              value={context.recommendationDetails}
              onChange={(value) => update('recommendationDetails', value)}
            />
          </div>
          <div className="tablet:col-span-2">
            <TextEntry label="Next steps" value={context.nextSteps} onChange={(value) => update('nextSteps', value)} />
          </div>
        </div>
      </Panel>

      <p role="status" className="text-caption text-text-3">
        {saved ? 'Report edits saved in this browser.' : 'Report edits are saved in this browser.'}
      </p>
    </div>
  );
}
