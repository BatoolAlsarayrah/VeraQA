import type { ComponentProps, ReactNode } from 'react';

import { Icon } from '@/components/domain/Icon';
import { cn } from '@/lib';

type Props = Omit<ComponentProps<'input'>, 'type'> & {
  label?: ReactNode;
  mixed?: boolean;
};

export function Checkbox({ label, mixed = false, className, ref, ...props }: Props) {
  const box = (
    <span className="relative inline-grid size-4.5 shrink-0 place-items-center">
      <input
        {...props}
        ref={(node) => {
          if (node) node.indeterminate = mixed;
          if (typeof ref === 'function') return ref(node);
          if (ref) ref.current = node;
        }}
        type="checkbox"
        className="peer size-4.5 cursor-pointer appearance-none rounded-inner border border-border-2 bg-surface transition-theme checked:border-primary-fill checked:bg-primary-fill indeterminate:border-primary-fill indeterminate:bg-primary-fill"
      />
      <span className="pointer-events-none absolute hidden h-0.5 w-2.5 rounded-pill bg-on-p peer-indeterminate:block" />
      <Icon
        name="check"
        size={14}
        className="pointer-events-none absolute hidden text-on-p peer-checked:block peer-indeterminate:hidden"
      />
    </span>
  );

  if (!label) return <span className={cn('inline-flex', className)}>{box}</span>;

  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2 text-body', className)}>
      {box}
      {label}
    </label>
  );
}
