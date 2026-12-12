import { Button } from '@/components/ui';
import { cn } from '@/lib';
import type { DefectStatus } from '@/types';

import { actions, type Move } from '../moves';

type Props = {
  moves: Move[];
  status: DefectStatus;
  onPick: (move: Move) => void;
  pinned?: boolean;
};

export function NextActions({ moves, status, onPick, pinned = false }: Props) {
  return (
    <div data-next className={cn('flex flex-wrap gap-2', pinned && '*:flex-1')}>
      {actions(moves, status).map(({ move, text, look }) => (
        <Button
          key={move.action}
          variant={look}
          size={pinned ? 'lg' : 'md'}
          onClick={() => onPick(move)}
        >
          {text}
        </Button>
      ))}
    </div>
  );
}
