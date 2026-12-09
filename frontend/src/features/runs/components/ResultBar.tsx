import type { ReactNode } from 'react';

import { StatusBadge } from '@/components/domain';
import type { TestResult } from '@/types';

type Props = {
  result: TestResult;
  children: ReactNode;
};

export function ResultBar({ result, children }: Props) {
  return (
    <div
      data-pinned
      className="sticky bottom-0 z-2 -mx-4 -mb-6 flex flex-wrap items-center gap-2 border-t border-border bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-theme"
    >
      <p className="mr-auto flex items-center gap-2 text-body-strong text-text">
        Result <StatusBadge status={result} />
      </p>
      <div className="flex gap-2 *:flex-1 has-[>*+*]:basis-full">{children}</div>
    </div>
  );
}
