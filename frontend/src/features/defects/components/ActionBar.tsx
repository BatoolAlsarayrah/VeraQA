import type { ReactNode } from 'react';

import { FormError } from '@/components/ui';

type Props = { error: string | null; children: ReactNode };

// Last on the page, so it stays pinned above the safe area while the whole defect scrolls by.
export function ActionBar({ error, children }: Props) {
  return (
    <div
      data-pinned
      className="sticky bottom-0 z-2 -mx-4 -mb-6 flex flex-col gap-2 border-t border-border bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-theme"
    >
      <FormError message={error} />
      {children}
    </div>
  );
}
