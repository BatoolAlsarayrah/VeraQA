import type { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';

import { StatusBadge } from '@/components/domain';
import { Button, Field, Textarea } from '@/components/ui';
import { cn } from '@/lib';
import type { ResultInput, Step, TestResult } from '@/types';

import { Verdicts } from './Verdicts';

type Props = {
  step: Step;
  index: number;
  result: TestResult;
  actual: string | null;
  open: boolean;
  ended: { n: number; result: 'failed' | 'blocked' } | null;
  editing: boolean;
  last: boolean;
  onPick: (result: Exclude<TestResult, 'not-run'>) => void;
  onReport?: (() => void) | undefined;
  children?: ReactNode;
};

const dots: Record<TestResult, string> = {
  passed: 'bg-ok-fill text-on-ok',
  failed: 'bg-bad-fill text-on-bad',
  blocked: 'bg-warn-fill text-on-ok',
  'not-run': 'bg-subtle text-text-2',
};

const rails: Record<TestResult, string> = {
  passed: 'bg-ok-fill',
  failed: 'bg-bad-border',
  blocked: 'bg-border',
  'not-run': 'bg-border',
};

export function StepRow(props: Props) {
  const { step, index, result, actual, open, ended, editing, last, onPick, onReport, children } =
    props;
  const { register, formState } = useFormContext<ResultInput>();
  const skipped = ended !== null && step.n > ended.n;
  const error = formState.errors.steps?.[index]?.actual?.message;

  return (
    <li
      className={cn('relative grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3.5', !last && 'pb-6')}
    >
      {!last && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-7 bottom-0 left-[calc(0.875rem-1px)] w-0.5 transition-colors duration-200',
            rails[result],
          )}
        />
      )}
      <span
        aria-hidden="true"
        className={cn(
          'relative grid size-7 place-items-center rounded-full text-body-sm font-semibold tabular-nums transition-colors duration-200',
          dots[result],
        )}
      >
        {step.n}
      </span>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="text-body text-text">
          <span className="sr-only">{`Step ${String(step.n)}: `}</span>
          {step.action}
          <p className="text-body-sm text-text-2">
            <span className="font-semibold text-text">Expected:</span> {step.expected}
          </p>
        </div>
        {skipped ? (
          <p className="text-caption text-text-3">
            {`Not run, ${ended.result === 'failed' ? 'failed' : 'blocked'} at step ${String(ended.n)}`}
          </p>
        ) : editing && open ? (
          <Verdicts n={step.n} value={result} onPick={onPick} />
        ) : editing ? (
          <p className="text-caption text-text-3">Not run yet</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={result} />
          </div>
        )}
        {editing && result === 'failed' && (
          <div className="flex animate-settle flex-col gap-3">
            <Field label="What actually happened?" error={error}>
              <Textarea grow {...register(`steps.${index}.actual`)} />
            </Field>
          </div>
        )}
        {!editing && result === 'failed' && actual && (
          <p className="text-body-sm text-text">
            <span className="font-semibold">What actually happened:</span> {actual}
          </p>
        )}
        {result === 'failed' && onReport && (
          <Button size="sm" variant="primary" onClick={onReport} className="self-start">
            Report defect
          </Button>
        )}
        {children}
      </div>
    </li>
  );
}
