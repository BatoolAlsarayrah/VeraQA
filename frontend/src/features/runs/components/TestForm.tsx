import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { FormProvider } from 'react-hook-form';

import { ChainStrip, DiscardChanges } from '@/components/domain';
import { FormError } from '@/components/ui';
import { defectsQuery } from '@/features/defects';
import { useApiForm } from '@/hooks';
import { outcome, ResultInput, type RunTest } from '@/types';

import { saveResult } from '../api';
import { clearDraft, readDraft, saveDraft } from '../draft';
import { chain } from '../story';
import { reasons, sentence } from '../words';
import { DraftNote } from './DraftNote';
import { ResultActions } from './ResultActions';
import { ResultPanel } from './ResultPanel';
import { StepList } from './StepList';
import { TestSide } from './TestSide';

type Props = {
  projectId: string;
  test: RunTest;
  active: boolean;
  onSaved: (result: RunTest, later: boolean) => Promise<void>;
};

const settled = new Set(['closed', 'invalid']);

function values(test: RunTest, fresh: boolean): ResultInput {
  const recorded = !fresh && test.steps.length > 0;
  return {
    environment: test.environment ?? test.run.environment,
    steps: recorded
      ? test.steps
      : test.testCase.steps.map((step) => ({ n: step.n, result: 'not-run', actual: null })),
    blocked:
      recorded && test.blocked
        ? {
            reason: test.blocked.reason,
            details: test.blocked.details,
            defectId: test.blocked.defect?.id ?? null,
          }
        : null,
  };
}

export function TestForm({ projectId, test, active, onSaved }: Props) {
  const later = useRef(false);
  const { number } = test.run;
  const { id } = test.testCase;
  const [draft] = useState(() =>
    active ? readDraft(projectId, number, id, test.testCase.steps.length) : null,
  );
  const [restored, setRestored] = useState(draft !== null);
  const [editing, setEditing] = useState(active && (test.result === 'not-run' || draft !== null));
  const defects = useQuery(defectsQuery(projectId));
  const open = (defects.data?.items ?? [])
    .filter((defect) => !settled.has(defect.status))
    .map(({ id: defectId, title, status }) => ({ id: defectId, title, status }));

  const { form, onSubmit, error, busy } = useApiForm({
    schema: ResultInput,
    defaultValues: draft ?? values(test, false),
    submit: (input) => saveResult(projectId, number, id, input),
    onSuccess: async (result) => {
      clearDraft(projectId, number, id);
      form.reset(values(result, false));
      setEditing(false);
      setRestored(false);
      await onSaved(result, later.current);
    },
  });

  const input = form.watch();
  const { steps, blocked } = input;
  const unsaved = editing && steps.some((step) => step.result !== 'not-run');
  const snapshot = JSON.stringify(input);

  useEffect(() => {
    if (busy || !editing) return;
    if (unsaved) saveDraft(projectId, number, id, JSON.parse(snapshot) as ResultInput);
    else clearDraft(projectId, number, id);
  }, [busy, editing, unsaved, snapshot, projectId, number, id]);

  const result = editing ? outcome(steps) : test.result === 'not-run' ? null : test.result;
  const blocking =
    blocked?.defectId != null
      ? (open.find((defect) => defect.id === blocked.defectId) ??
        (test.blocked?.defect?.id === blocked.defectId ? test.blocked.defect : null))
      : null;
  const at = steps.find((step) => step.result === result)?.n ?? null;
  const defect = result === 'blocked' ? blocking : test.defect;
  const blockedNote = blocked?.reason
    ? [reasons[blocked.reason], blocking?.id, blocked.details].filter(Boolean).join(' · ')
    : undefined;

  function again() {
    later.current = false;
    form.reset(values(test, true));
    setEditing(true);
  }

  function clear() {
    clearDraft(projectId, number, id);
    setRestored(false);
    form.reset(values(test, false));
    setEditing(active && test.result === 'not-run');
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <ChainStrip
          label={`Where ${id} is in the workflow`}
          links={chain(test, { result, step: result === 'passed' ? null : at, defect })}
          className="rounded-panel border border-border bg-surface px-4 py-4 transition-theme tablet:px-6 tablet:py-5"
        />
        {restored && unsaved && <DraftNote onClear={clear} />}
        <FormError message={error} />
        <div className="grid items-start gap-5 desktop:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)]">
          <div className="max-desktop:contents desktop:sticky desktop:top-20 desktop:col-start-2 desktop:row-start-1 desktop:flex desktop:flex-col desktop:gap-5">
            <TestSide projectId={projectId} test={test} editing={editing} active={active} />
            <ResultPanel
              className="max-desktop:order-3"
              result={result ?? 'not-run'}
              sentence={sentence({
                result,
                steps,
                blocked: blocked && { reason: blocked.reason, defect: blocking },
                defect,
              })}
              note={!active ? `Run ${String(number)} is closed.` : undefined}
              actions={
                <ResultActions
                  test={test}
                  editing={editing}
                  active={active}
                  blocked={result === 'blocked'}
                  busy={busy}
                  onLater={() => (later.current = true)}
                  onSave={() => (later.current = false)}
                  onAgain={again}
                />
              }
            />
          </div>
          <div className="rounded-panel border border-border bg-surface px-4 py-5 transition-theme max-desktop:order-2 tablet:px-6 desktop:col-start-1 desktop:row-start-1">
            <StepList
              steps={test.testCase.steps}
              editing={editing}
              defects={open}
              blockedNote={blockedNote}
            />
          </div>
        </div>
      </form>
      <DiscardChanges
        title={
          <>
            Leave <span className="font-mono">{id}</span> without saving?
          </>
        }
        message="Your step results stay here as an unsaved draft."
        stay="Keep testing"
        leave="Leave"
        unload={false}
        dirty={unsaved && !busy}
      />
    </FormProvider>
  );
}
