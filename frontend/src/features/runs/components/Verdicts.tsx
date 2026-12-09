import { buttonClass } from '@/components/ui';
import { cn } from '@/lib';
import type { TestResult } from '@/types';

type Verdict = Exclude<TestResult, 'not-run'>;

type Props = {
  n: number;
  value: TestResult;
  onPick: (result: Verdict) => void;
};

const verdicts: { value: Verdict; label: string; on: string }[] = [
  {
    value: 'passed',
    label: 'Pass',
    on: 'bg-ok-bg! text-st-ok! inset-ring-[1.5px] inset-ring-ok',
  },
  {
    value: 'failed',
    label: 'Fail',
    on: 'bg-bad-bg! text-st-bad! inset-ring-[1.5px] inset-ring-bad',
  },
  {
    value: 'blocked',
    label: 'Blocked',
    on: 'bg-warn-bg! text-st-warn! inset-ring-[1.5px] inset-ring-warn',
  },
];

export function Verdicts({ n, value, onPick }: Props) {
  return (
    <div role="group" aria-label={`Result of step ${String(n)}`} className="flex flex-wrap gap-2">
      {verdicts.map((verdict) => {
        const pressed = value === verdict.value;
        return (
          <button
            key={verdict.value}
            type="button"
            aria-pressed={pressed}
            onClick={() => onPick(verdict.value)}
            className={cn(
              buttonClass({ variant: 'secondary', size: 'sm', iconOnly: false }),
              'max-tablet:min-h-11 max-tablet:max-w-32 max-tablet:min-w-16 max-tablet:flex-1 max-tablet:px-2',
              pressed && verdict.on,
            )}
          >
            {verdict.label}
          </button>
        );
      })}
    </div>
  );
}
