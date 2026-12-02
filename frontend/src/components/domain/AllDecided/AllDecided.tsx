import type { ReactNode } from 'react';

import { cn } from '@/lib';

type Props = {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function AllDecided({ title, children, action, className }: Props) {
  return (
    <section
      aria-labelledby="all-decided"
      className={cn(
        'grid place-items-center rounded-panel border border-border bg-surface px-6 py-12 text-center transition-theme',
        className,
      )}
    >
      <div className="flex max-w-md flex-col items-center">
        <svg width="72" height="72" viewBox="0 0 32 32" aria-hidden="true" className="mb-3.5">
          <path
            d="M5 16L12.5 23.5L27 8"
            className="animate-draw-long fill-none stroke-primary [stroke-width:2.2] [stroke-dasharray:60] [stroke-linecap:round] [stroke-linejoin:round]"
          />
          <circle
            cx="5"
            cy="16"
            r="2.6"
            className="origin-center animate-pop fill-primary [transform-box:fill-box]"
          />
          <circle
            cx="12.5"
            cy="23.5"
            r="2.6"
            className="origin-center animate-pop fill-primary [animation-delay:0.25s] [transform-box:fill-box]"
          />
          <circle
            cx="27"
            cy="8"
            r="3.2"
            className="origin-center animate-pop fill-primary [animation-delay:0.55s] [transform-box:fill-box]"
          />
        </svg>
        <h2 id="all-decided" className="text-dialog-title text-text">
          {title}
        </h2>
        <p className="mt-1 mb-4 text-body text-text-2">{children}</p>
        {action}
      </div>
    </section>
  );
}
