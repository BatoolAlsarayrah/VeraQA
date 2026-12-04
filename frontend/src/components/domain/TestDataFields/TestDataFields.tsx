import { useEffect, useRef } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { TestDataItem } from '@/types';

type Values = { testData: TestDataItem[] };

type Props = {
  focus?: boolean;
};

export function TestDataFields({ focus = false }: Props) {
  const form = useFormContext<Values>();
  const rows = useFieldArray({ control: form.control, name: 'testData' });
  const { errors } = form.formState;
  // StrictMode runs effects twice, so a ref keeps the row from being added twice.
  const step = useRef<'add' | 'focus' | 'done'>(focus ? 'add' : 'done');
  const empty = rows.fields.length === 0;

  useEffect(() => {
    if (step.current === 'add' && empty) {
      step.current = 'focus';
      rows.append({ label: '', value: '' }, { shouldFocus: false });
      return;
    }
    if (step.current === 'done' || empty) return;
    step.current = 'done';
    form.setFocus('testData.0.label');
  }, [empty, rows, form]);

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 text-label text-text">Test data</legend>
      {empty && <p className="text-body-sm text-text-2">No test data yet.</p>}
      {rows.fields.map((row, index) => {
        const message = errors.testData?.[index]?.label?.message;
        return (
          <div key={row.id} className="flex flex-col gap-1">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 tablet:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]">
              <Input
                aria-label={`Name of value ${String(index + 1)}`}
                aria-invalid={Boolean(message)}
                placeholder="Name, for example Email"
                {...form.register(`testData.${index}.label`)}
              />
              <Input
                aria-label={`Value ${String(index + 1)}`}
                placeholder="Value"
                className="max-tablet:col-start-1 max-tablet:row-start-2"
                {...form.register(`testData.${index}.value`)}
              />
              <Button
                variant="ghost"
                icon="x"
                aria-label={`Remove value ${String(index + 1)}`}
                onClick={() => rows.remove(index)}
                className="max-tablet:row-span-2 max-tablet:self-center"
              />
            </div>
            {message && <p className="text-body-sm text-bad">{message}</p>}
          </div>
        );
      })}
      <Button
        icon="plus"
        size="sm"
        className="self-start"
        onClick={() => rows.append({ label: '', value: '' }, { shouldFocus: true })}
      >
        Add test data
      </Button>
    </fieldset>
  );
}
