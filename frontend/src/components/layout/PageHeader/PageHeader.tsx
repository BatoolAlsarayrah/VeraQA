import { type ReactNode, useEffect, useRef } from 'react';

import { BackButton } from '@/components/ui/BackButton';
import { cn } from '@/lib';

type Props = {
  title: ReactNode;
  eyebrow?: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
  back?: { to: string; label: string };
  focusKey?: string | undefined;
  className?: string;
};

export function PageHeader(props: Props) {
  const { title, eyebrow, lede, actions, back, focusKey, className } = props;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusKey) heading.current?.focus();
  }, [focusKey]);

  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {back && (
          <div className="max-tablet:hidden">
            <BackButton to={back.to} label={back.label} />
          </div>
        )}
        <div className="min-w-0">
          {eyebrow && <div className="mb-1 flex flex-wrap items-center gap-2">{eyebrow}</div>}
          <h1
            ref={heading}
            tabIndex={focusKey === undefined ? undefined : -1}
            className="text-headline text-balance text-text outline-none"
          >
            {title}
          </h1>
          {lede && <p className="mt-1 max-w-[68ch] text-pretty text-text-2">{lede}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
