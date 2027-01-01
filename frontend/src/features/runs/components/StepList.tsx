import { useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { Button, Textarea, useToast } from '@/components/ui';
import {
  type BlockedReason,
  type DefectRef,
  nextStep,
  type ResultInput,
  type Step,
  type TestResult,
} from '@/types';

import { BlockedForm } from './BlockedForm';
import { StepRow } from './StepRow';

type Props = {
  steps: Step[];
  editing: boolean;
  defects: DefectRef[];
  blockedNote?: string;
  reported: boolean;
  onReport?: ((n: number, kind: 'failed' | 'blocked') => void) | undefined;
  canEditSteps: boolean;
  onSaveSteps: (steps: Pick<Step, 'action' | 'expected'>[]) => Promise<void>;
};

export function StepList(props: Props) {
  const { steps, editing, defects, blockedNote, reported, onReport, canEditSteps, onSaveSteps } = props;
  const { watch, setValue, getValues, formState } = useFormContext<ResultInput>();
  const toast = useToast();
  const [editingSteps, setEditingSteps] = useState(false);
  const [savingSteps, setSavingSteps] = useState(false);
  const [draftSteps, setDraftSteps] = useState(() => steps.map(({ action, expected }) => ({ action, expected })));
  const results = watch('steps');
  const current = nextStep(results);
  const end = results.find((step) => step.result === 'failed' || step.result === 'blocked');
  const ended = end ? { n: end.n, result: end.result as 'failed' | 'blocked' } : null;
  const listError = formState.errors.steps?.message ?? formState.errors.steps?.root?.message;

  function pick(index: number, result: Exclude<TestResult, 'not-run'>) {
    const options = { shouldDirty: true, shouldValidate: formState.isSubmitted };
    const before = getValues('steps');
    const blockedBefore = getValues('blocked');
    if (before[index]?.result === result) return;
    // Steps run in order, so a new result here undoes everything after it.
    const next = before.map((step, at) => {
      if (at === index)
        return { ...step, result, actual: result === 'failed' ? step.actual : null };
      if (at > index) return { ...step, result: 'not-run' as const, actual: null };
      return step;
    });
    setValue('steps', next, options);
    if (result === 'blocked' && !getValues('blocked')) {
      setValue('blocked', { reason: '' as BlockedReason, details: '', defectId: null }, options);
    }
    if (result !== 'blocked' && !next.some((step) => step.result === 'blocked')) {
      setValue('blocked', null, options);
    }
    const cleared = before
      .slice(index + 1)
      .filter((step) => step.result !== 'not-run' || step.actual);
    const first = cleared[0];
    const last = cleared.at(-1);
    if (!first || !last) return;
    toast(
      first === last
        ? `Step ${String(first.n)} cleared`
        : `Steps ${String(first.n)}–${String(last.n)} cleared`,
      {
        undo: () => {
          setValue('steps', before, options);
          setValue('blocked', blockedBefore, options);
        },
      },
    );
  }

  return (
    <section aria-labelledby="steps-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="steps-title" tabIndex={-1} className="text-title text-text outline-none">Steps</h2>
        {canEditSteps && !editingSteps && <Button size="sm" variant="secondary" type="button" onClick={() => setEditingSteps(true)}>Edit steps</Button>}
      </div>
      {editingSteps && <p className="text-body-sm text-text-2">Step edits are available before a result is recorded. A Failed result locks the steps.</p>}
      {listError && (
        <p role="alert" className="text-body-sm text-bad">
          {listError}
        </p>
      )}
      <ol>
        {(editingSteps ? draftSteps.map((draft, index) => ({ ...draft, n: index + 1 })) : steps).map((step, index) => {
          if (editingSteps) return (
            <li key={`edit-step-${String(index)}`} className="mb-4 grid grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-3">
              <span className="mt-2 grid size-7 place-items-center rounded-full bg-subtle text-body-sm font-semibold tabular-nums">{index + 1}</span>
              <div className="grid gap-2 tablet:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <Textarea aria-label={`Step ${String(index + 1)}, what to do`} placeholder="What to do" value={draftSteps[index]?.action ?? ''} onChange={(event) => setDraftSteps((current) => current.map((item, at) => at === index ? { ...item, action: event.target.value } : item))} />
                <Textarea aria-label={`Step ${String(index + 1)}, expected result`} placeholder="Expected result" value={draftSteps[index]?.expected ?? ''} onChange={(event) => setDraftSteps((current) => current.map((item, at) => at === index ? { ...item, expected: event.target.value } : item))} />
                <Button size="sm" variant="ghost" type="button" disabled={draftSteps.length === 1} aria-label={`Remove step ${String(index + 1)}`} onClick={() => setDraftSteps((current) => current.filter((_, at) => at !== index))}>Remove</Button>
              </div>
            </li>
          );
          const result = results[index]?.result ?? 'not-run';
          return (
            <StepRow
              key={step.n}
              step={step}
              index={index}
              result={result}
              actual={results[index]?.actual ?? null}
              open={result !== 'not-run' || step.n === current}
              ended={ended}
              editing={editing}
              last={index === steps.length - 1}
              onPick={(verdict) => pick(index, verdict)}
              onReport={onReport && !reported ? () => onReport(step.n, 'failed') : undefined}
            >
              {result === 'blocked' &&
                (editing ? (
                  <BlockedForm
                    defects={defects}
                    onReport={onReport && (() => onReport(step.n, 'blocked'))}
                  />
                ) : (
                  blockedNote && <p className="text-body-sm text-text">{blockedNote}</p>
                ))}
            </StepRow>
          );
        })}
      </ol>
      {editingSteps && <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" type="button" onClick={() => { setDraftSteps(steps.map(({ action, expected }) => ({ action, expected }))); setEditingSteps(false); }}>Cancel</Button>
        <Button size="sm" variant="secondary" type="button" onClick={() => setDraftSteps((current) => [...current, { action: '', expected: '' }])}>Add step</Button>
        <Button size="sm" variant="primary" type="button" loading={savingSteps} onClick={() => {
          setSavingSteps(true);
          void onSaveSteps(draftSteps).then(() => setEditingSteps(false)).catch((error: unknown) => toast(error instanceof Error ? error.message : 'Could not save steps')).finally(() => setSavingSteps(false));
        }}>Save steps</Button>
      </div>}
    </section>
  );
}
