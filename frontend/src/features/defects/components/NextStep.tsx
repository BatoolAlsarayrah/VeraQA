import { useEffect, useRef } from 'react';

import { Button, FormError, Panel } from '@/components/ui';
import type { Defect } from '@/types';

import { actions, type Move } from '../moves';
import { nextStep } from '../next';

type Props = {
  defect: Defect;
  fixer: boolean;
  moves: Move[];
  error: string | null;
  onPick: (move: Move) => void;
};

export function NextStep({ defect, fixer, moves, error, onPick }: Props) {
  const { heading, text } = nextStep(defect, fixer);
  const buttons = actions(moves, defect.status);
  const area = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // The button just used is gone once the status changes, so focus stays in this panel: on the
  // next action, or on the heading when there's nothing left to do.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const panel = area.current;
    (panel?.querySelector('button') ?? panel?.querySelector('h3'))?.focus();
  }, [defect.status]);

  return (
    <Panel title="What happens next">
      <div ref={area} className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 tabIndex={-1} className="text-label text-text outline-none">
            {heading}
          </h3>
          <p className="text-body text-text-2">{text}</p>
        </div>
        <FormError message={error} />
        {buttons.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {buttons.map(({ move, text: name, look }) => (
              <Button key={move.action} variant={look} onClick={() => onPick(move)}>
                {name}
              </Button>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
