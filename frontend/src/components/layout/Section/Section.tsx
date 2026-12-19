import { type ReactNode, useId } from 'react';

import { cn } from '@/lib';

type Props = { title: string; caption?: string; stacked?: boolean; children: ReactNode };

export function Section({ title, caption, stacked = false, children }: Props) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className={cn(
        'grid gap-x-6 gap-y-3 border-t border-border px-4 py-5 first:border-t-0 tablet:px-6',
        !stacked && 'tablet:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]',
      )}
    >
      <div>
        <h2 id={id} className="text-title text-text">
          {title}
        </h2>
        {caption && <p className="mt-1 text-body-sm text-text-2">{caption}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
