import { useEffect, useRef } from 'react';

import { FormError, Panel } from '@/components/ui';
import type { Defect } from '@/types';

import type { Move } from '../moves';
import { nextStep } from '../next';
import { NextActions } from './NextActions';

type Props = {
  defect: Defect;
  fixer: boolean;
  moves: Move[];
  error: string | null;
  onPick: (move: Move) => void;
  pinned: boolean;
};

export function NextStep({ defect, fixer, moves, error, onPick, pinned }: Props) {
  const { heading, text } = nextStep(defect, fixer);
  const area = useRef<HTMLDivElement>(null);
  const shown = useRef(defect.status);

  // The button just used is gone once the status changes, so focus moves to the next action (here,
  // or in the bar pinned on phones), or to this heading when there's nothing left to do.
  useEffect(() => {
    if (shown.current === defect.status) return;
    shown.current = defect.status;
    const next = document.querySelector<HTMLElement>('[data-next] button');
    if (next) next.focus({ preventScroll: pinned });
    else area.current?.querySelector('h3')?.focus();
  }, [defect.status, pinned]);

  return (
    <Panel title="What happens next">
      <div ref={area} className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 tabIndex={-1} className="text-label text-text outline-none">
            {heading}
          </h3>
          <p className="text-body text-text-2">{text}</p>
        </div>
        {!pinned && <FormError message={error} />}
        {!pinned && moves.length > 0 && (
          <NextActions moves={moves} status={defect.status} onPick={onPick} />
        )}
      </div>
    </Panel>
  );
}
