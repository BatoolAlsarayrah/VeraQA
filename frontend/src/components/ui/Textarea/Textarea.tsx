import type { ComponentProps } from 'react';

import { cn } from '@/lib';

import { fieldClass, useControl } from '../Field';

type Props = ComponentProps<'textarea'> & {
  grow?: boolean;
};

const sized = () => typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content');

// Browsers without field-sizing (Firefox) grow the box from its scroll height instead.
function fit(element: HTMLTextAreaElement | null) {
  if (!element || sized()) return;
  element.style.height = 'auto';
  element.style.height = `${String(element.scrollHeight + element.offsetHeight - element.clientHeight)}px`;
}

export function Textarea({ className, grow = false, ref, onInput, ...props }: Props) {
  const control = useControl(props);

  return (
    <textarea
      {...props}
      {...control}
      rows={grow ? 1 : props.rows}
      ref={(element) => {
        if (typeof ref === 'function') ref(element);
        else if (ref) ref.current = element;
        if (grow) fit(element);
      }}
      onInput={(event) => {
        if (grow) fit(event.currentTarget);
        onInput?.(event);
      }}
      className={cn(
        fieldClass,
        grow
          ? 'field-sizing-content min-h-10 resize-none overflow-hidden bg-surface px-3 py-2'
          : 'resize-y bg-field px-3 py-2.5',
        !grow && props.rows === undefined && 'min-h-24',
        className,
      )}
    />
  );
}
