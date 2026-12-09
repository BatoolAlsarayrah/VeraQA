import { useFormContext } from 'react-hook-form';

import type { BlockedReason, DefectRef, ResultInput, Step, TestResult } from '@/types';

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
  const results = watch('steps');
  const blockedAt = results.find((step) => step.result === 'blocked')?.n ?? null;
  const listError = formState.errors.steps?.message ?? formState.errors.steps?.root?.message;

  function pick(index: number, result: Exclude<TestResult, 'not-run'>) {
    const options = { shouldDirty: true, shouldValidate: formState.isSubmitted };
    const current = getValues('steps');
    const next = current.map((step, at) => {
      if (at === index)
        return { ...step, result, actual: result === 'failed' ? step.actual : null };
      if (result === 'blocked' && at > index)
        return { ...step, result: 'not-run' as const, actual: null };
      return step;
    });
    setValue('steps', next, options);
    if (result === 'blocked' && !getValues('blocked')) {
      setValue('blocked', { reason: '' as BlockedReason, details: '', defectId: null }, options);
    }
    if (result !== 'blocked' && !next.some((step) => step.result === 'blocked')) {
      setValue('blocked', null, options);
    }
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
              blockedAt={blockedAt}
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
