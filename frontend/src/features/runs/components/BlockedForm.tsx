import { useFormContext } from 'react-hook-form';

import { Button, Field, Select, Textarea } from '@/components/ui';
import type { BlockedReason, DefectRef, ResultInput } from '@/types';

import { defectLabel, reasons } from '../words';

type Props = {
  defects: DefectRef[];
  onReport?: (() => void) | undefined;
};

export function BlockedForm({ defects, onReport }: Props) {
  const { register, watch, formState } = useFormContext<ResultInput>();
  const reason = watch('blocked.reason') as BlockedReason | '';
  // Controlled, so a defect reported from here is selected once its option renders.
  const defectId = watch('blocked.defectId');
  const errors = formState.errors.blocked;

  return (
    <div className="flex animate-settle flex-col gap-4">
      <div className="grid gap-4 tablet:grid-cols-2">
        <Field label="Why is it blocked?" error={errors?.reason?.message ?? errors?.message}>
          <Select {...register('blocked.reason')}>
            <option value="" disabled>
              Choose a reason
            </option>
            {Object.entries(reasons).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        {reason === 'blocked-by-defect' && (
          <Field
            label="Blocked by"
            error={errors?.defectId?.message}
            help={defects.length ? undefined : 'No defect is open. Report a new one.'}
          >
            <Select
              {...register('blocked.defectId', { setValueAs: (value: string) => value || null })}
              value={defectId ?? ''}
            >
              <option value="">Choose a defect</option>
              {defects.map((defect) => (
                <option key={defect.id} value={defect.id}>
                  {defectLabel(defect)}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
      {reason === 'blocked-by-defect' && onReport && (
        <Button size="sm" onClick={onReport} className="self-start">
          Or report a new defect
        </Button>
      )}
      <Field
        label={reason === 'other' ? 'Details' : 'Details (optional)'}
        error={errors?.details?.message}
      >
        <Textarea grow {...register('blocked.details')} />
      </Field>
    </div>
  );
}
