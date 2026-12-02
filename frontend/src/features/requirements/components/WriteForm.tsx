import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import { Button, Field, Textarea } from '@/components/ui';
import { HttpError } from '@/lib';
import { TypedRequirementsInput } from '@/types';

import { analyzeTyped } from '../api';
import { StartError } from './StartError';

type Props = {
  projectId: string;
  onStarted: () => void;
};

export function WriteForm({ projectId, onStarted }: Props) {
  const form = useForm<TypedRequirementsInput>({
    resolver: zodResolver(TypedRequirementsInput),
    defaultValues: { text: '' },
  });
  const start = useMutation({
    mutationFn: ({ text }: TypedRequirementsInput) => analyzeTyped(projectId, text),
    onSuccess: onStarted,
    onError: (error) => {
      const text = error instanceof HttpError && error.status === 422 ? error.fields.text : null;
      if (text) form.setError('text', { message: text }, { shouldFocus: true });
    },
  });
  const placed = Boolean(form.formState.errors.text);

  return (
    <form
      noValidate
      onSubmit={(event) => void form.handleSubmit((values) => start.mutate(values))(event)}
      className="flex flex-col gap-4"
    >
      <Field
        label="Requirements, one per line"
        help="You can paste straight from a document. Numbering is ignored."
        error={form.formState.errors.text?.message}
      >
        <Textarea rows={8} {...form.register('text')} />
      </Field>
      <StartError projectId={projectId} error={placed ? null : start.error} />
      <div className="flex justify-end border-t border-border pt-4">
        <Button type="submit" variant="ai" loading={start.isPending} className="max-tablet:w-full">
          Analyze with AI
        </Button>
      </div>
    </form>
  );
}
