import type { ReactNode, RefObject } from 'react';

import { cn } from '@/lib';

type Props = {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  slim?: boolean;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  className?: string;
};

export function AllDecided(props: Props) {
  const { title, children, action, slim = false, headingRef, className } = props;
  return (
    <section
      aria-labelledby="all-decided"
      className={cn(
        'rounded-panel border border-border bg-surface transition-theme',
        slim
          ? 'flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 tablet:px-6'
          : 'grid place-items-center px-6 py-12 text-center',
        className,
      )}
    >
      <div
        className={cn(
          'flex',
          slim ? 'min-w-0 flex-1 basis-64 items-center gap-4' : 'max-w-md flex-col items-center',
        )}
      >
        <svg
          width={slim ? 40 : 72}
          height={slim ? 40 : 72}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className={cn('shrink-0', !slim && 'mb-3.5')}
        >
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
        <div>
          <h2
            id="all-decided"
            ref={headingRef}
            tabIndex={headingRef ? -1 : undefined}
            className={cn(
              'outline-none',
              slim ? 'text-title text-text' : 'text-dialog-title text-text',
            )}
          >
            {title}
          </h2>
          <p className={cn('mt-1 text-body text-text-2', !slim && 'mb-4')}>{children}</p>
        </div>
        {!slim && action}
      </div>
      {slim && action}
    </section>
  );
}
