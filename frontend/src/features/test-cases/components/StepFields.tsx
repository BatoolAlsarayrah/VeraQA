import { useFieldArray, useFormContext } from 'react-hook-form';

import { Button, Textarea } from '@/components/ui';
import type { TestCaseInput } from '@/types';

type Values = Pick<TestCaseInput, 'steps'>;

export function StepFields() {
  const form = useFormContext<Values>();
  const steps = useFieldArray({ control: form.control, name: 'steps' });
  const { errors } = form.formState;
  const last = steps.fields.length - 1;
  const message = errors.steps?.message ?? errors.steps?.root?.message;

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 text-label text-text">Steps and expected results</legend>
      {message && <p className="text-body-sm text-bad">{message}</p>}
      <ol className="flex flex-col gap-3">
        {steps.fields.map((row, index) => {
          const n = String(index + 1);
          const problem = errors.steps?.[index];
          const problems = [problem?.action?.message, problem?.expected?.message].filter(Boolean);
          return (
            <li
              key={row.id}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2"
            >
              <span
                aria-hidden="true"
                className="mt-2 grid size-7 place-items-center rounded-full bg-subtle text-body-sm font-semibold text-text-2 tabular-nums transition-theme"
              >
                {n}
              </span>
              <div className="grid min-w-0 gap-2 tablet:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <Textarea
                  grow
                  aria-label={`Step ${n}, what to do`}
                  aria-invalid={Boolean(problem?.action)}
                  placeholder="What to do"
                  {...form.register(`steps.${index}.action`)}
                />
                <Textarea
                  grow
                  aria-label={`Step ${n}, expected result`}
                  aria-invalid={Boolean(problem?.expected)}
                  placeholder="What should happen"
                  {...form.register(`steps.${index}.expected`)}
                />
                <span className="grid grid-cols-3 gap-1 justify-self-end tablet:self-start">
                  {index > 0 && (
                    <Button
                      variant="ghost"
                      icon="chevron-left"
                      aria-label={`Move step ${n} up`}
                      className="col-start-1 [&_svg]:rotate-90"
                      onClick={() => steps.move(index, index - 1)}
                    />
                  )}
                  {index < last && (
                    <Button
                      variant="ghost"
                      icon="chevron-left"
                      aria-label={`Move step ${n} down`}
                      className="col-start-2 [&_svg]:-rotate-90"
                      onClick={() => steps.move(index, index + 1)}
                    />
                  )}
                  {last > 0 && (
                    <Button
                      variant="ghost"
                      icon="x"
                      aria-label={`Remove step ${n}`}
                      className="col-start-3"
                      onClick={() => steps.remove(index)}
                    />
                  )}
                </span>
                {problems.map((text) => (
                  <p key={text} className="text-body-sm text-bad tablet:col-span-3">
                    {text}
                  </p>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      <Button
        icon="plus"
        size="sm"
        className="self-start tablet:ml-10"
        onClick={() => steps.append({ action: '', expected: '' }, { shouldFocus: true })}
      >
        Add a step
      </Button>
    </fieldset>
  );
}
