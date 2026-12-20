import { type ReactNode, useId } from 'react';

type Props = { title: string; caption: string; children: ReactNode };

export function DangerRow({ title, caption, children }: Props) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 border-t border-bad-border px-4 py-4 first:border-t-0 tablet:flex-row tablet:items-center tablet:justify-between tablet:gap-6 tablet:px-6"
    >
      <div className="min-w-0">
        <h3 id={id} className="text-title text-text">
          {title}
        </h3>
        <p className="mt-1 text-body-sm text-text-2">{caption}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 tablet:max-w-1/2 tablet:shrink-0">
        {children}
      </div>
    </section>
  );
}
