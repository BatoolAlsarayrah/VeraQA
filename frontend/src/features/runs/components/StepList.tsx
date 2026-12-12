import { useFormContext } from 'react-hook-form';

import { useToast } from '@/components/ui';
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
};

export function StepList(props: Props) {
  const { steps, editing, defects, blockedNote, reported, onReport } = props;
  const { watch, setValue, getValues, formState } = useFormContext<ResultInput>();
  const toast = useToast();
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
      <h2 id="steps-title" tabIndex={-1} className="text-title text-text outline-none">
        Steps
      </h2>
      {listError && (
        <p role="alert" className="text-body-sm text-bad">
          {listError}
        </p>
      )}
      <ol>
        {steps.map((step, index) => {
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
    </section>
  );
}
