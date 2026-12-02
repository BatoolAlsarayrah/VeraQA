import * as m from 'motion/react-m';
import { useEffect } from 'react';

import { Button, Field, FormError, Textarea } from '@/components/ui';
import { useApiForm } from '@/hooks';
import { EditedRewrite } from '@/types';

type Props = {
  rewrite: string;
  onAccept: (text: string) => Promise<unknown>;
  onCancel: () => void;
};

export function RewriteEditor({ rewrite, onAccept, onCancel }: Props) {
  const { form, onSubmit, error, busy } = useApiForm({
    schema: EditedRewrite,
    defaultValues: { text: rewrite },
    submit: ({ text }) => onAccept(text),
  });
  const { setFocus } = form;

  useEffect(() => setFocus('text'), [setFocus]);

  return (
    <m.form
      onSubmit={onSubmit}
      noValidate
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="-mx-1 overflow-hidden px-1"
    >
      <div className="flex flex-col gap-3 pt-2 pb-1">
        <FormError message={error} />
        <Field label="Edited text" error={form.formState.errors.text?.message}>
          <Textarea rows={3} {...form.register('text')} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="ai" size="sm" loading={busy}>
            Accept edited text
          </Button>
          <Button size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </m.form>
  );
}
