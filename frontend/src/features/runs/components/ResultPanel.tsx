import type { ReactNode, RefObject } from 'react';

import { StatusBadge } from '@/components/domain';
import { Panel } from '@/components/ui';
import { cn } from '@/lib';
import type { TestResult } from '@/types';

type Props = {
  result: TestResult;
  sentence: string;
  note?: string;
  actions?: ReactNode;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  className?: string;
};

export function ResultPanel({ result, sentence, note, actions, headingRef, className }: Props) {
  return (
    <Panel className={cn('flex flex-col gap-4', className)}>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="flex items-center gap-2 text-title text-text outline-none"
      >
        Result <StatusBadge status={result} />
      </h2>
      <p aria-live="polite" className="text-body-sm text-text-2">
        {sentence}
      </p>
      {note && <p className="text-caption text-text-3">{note}</p>}
      {actions && <div className="flex flex-col gap-2">{actions}</div>}
    </Panel>
  );
}
