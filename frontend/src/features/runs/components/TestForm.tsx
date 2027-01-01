import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { FormProvider } from 'react-hook-form';

import { ChainStrip, DiscardChanges } from '@/components/domain';
import { FormError, useToast } from '@/components/ui';
import { defectsQuery } from '@/features/defects';
import { useApiForm, useCan, useMediaQuery } from '@/hooks';
import { type Defect, outcome, ResultInput, type RunTest } from '@/types';

import { saveResult, updateRunTestSteps } from '../api';
import { clearDraft, readDraft, saveDraft } from '../draft';
import { useStepFocus } from '../focus';
import type { Source } from '../report';
import { chain } from '../story';
import { values } from '../values';
import { reasons, sentence } from '../words';
import { DraftNote } from './DraftNote';
import { ReportDefect } from './ReportDefect';
import { ResultActions } from './ResultActions';
import { ResultBar } from './ResultBar';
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

export function TestForm({ projectId, test, active, onSaved }: Props) {
  const toast = useToast();
  const canReport = useCan('report');
  const canEditSteps = useCan('edit') && active && test.result === 'not-run';
  const wide = useMediaQuery('(min-width: 901px)');
  const later = useRef(false);
  const [report, setReport] = useState<Source | null>(null);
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

  const refocus = useStepFocus(report !== null, editing, (n) =>
    form.setFocus(`steps.${n - 1}.actual`),
  );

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

  const pinned = editing && !wide;
  const actions = (size: 'md' | 'lg') => (
    <ResultActions
      test={test}
      editing={editing}
      active={active}
      blocked={result === 'blocked'}
      busy={busy}
      size={size}
      onLater={() => (later.current = true)}
      onSave={() => (later.current = false)}
      onAgain={again}
    />
  );

  function again() {
    later.current = false;
    form.reset(values(test, true));
    setEditing(true);
  }

  function reported(created: Defect) {
    setReport(null);
    toast(`${created.id} reported. ${created.assignee.name} is notified.`);
    if (!report) return;
    const options = { shouldDirty: true, shouldValidate: form.formState.isSubmitted };
    // The report is the latest word on what happened, so the step takes its Actual.
    if (report.kind !== 'blocked') {
      const index = steps.findIndex((step) => step.n === report.n);
      if (index >= 0) form.setValue(`steps.${index}.actual`, created.actual, options);
      refocus(report.n);
      return;
    }
    form.setValue('blocked.details', created.actual, options);
    form.setValue('blocked.defectId', created.id, options);
  }

  function clear() {
    clearDraft(projectId, number, id);
    setRestored(false);
    form.reset(values(test, false));
    setEditing(active && test.result === 'not-run');
  }

  async function saveSteps(next: { action: string; expected: string }[]) {
    const savedSteps = await updateRunTestSteps(projectId, number, id, next);
    clearDraft(projectId, number, id);
    setRestored(false);
    form.reset({
      ...values(test, false),
      steps: savedSteps.map(({ n }) => ({ n, result: 'not-run' as const, actual: null })),
    });
    toast('Test case steps saved');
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
            <TestSide test={test} editing={editing} />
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
              actions={pinned ? undefined : actions('md')}
            />
          </div>
          <div className="rounded-panel border border-border bg-surface px-4 py-5 transition-theme max-desktop:order-2 tablet:px-6 desktop:col-start-1 desktop:row-start-1">
            <StepList
              key={JSON.stringify(test.testCase.steps.map(({ action, expected }) => [action, expected]))}
              steps={test.testCase.steps}
              editing={editing}
              defects={open}
              blockedNote={blockedNote}
              reported={test.defect !== null}
              onReport={active && canReport ? (n, kind) => setReport({ n, kind }) : undefined}
              canEditSteps={canEditSteps}
              onSaveSteps={saveSteps}
            />
          </div>
        </div>
        {pinned && <ResultBar result={result ?? 'not-run'}>{actions('lg')}</ResultBar>}
      </form>
      {report && (
        <ReportDefect
          projectId={projectId}
          test={test}
          source={report}
          actual={
            report.kind === 'failed'
              ? (steps.find((step) => step.n === report.n)?.actual ?? '')
              : (blocked?.details ?? '')
          }
          blockedReason={report.kind === 'blocked' ? (blocked?.reason ?? null) : null}
          environment={input.environment}
          onClose={() => setReport(null)}
          onReported={reported}
        />
      )}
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
