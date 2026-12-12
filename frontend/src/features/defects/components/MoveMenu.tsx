import { Button, Popover } from '@/components/ui';

import { choice, type Move } from '../moves';

type Props = {
  id: string;
  moves: Move[];
  onPick: (move: Move) => void;
};

export function MoveMenu({ id, moves, onPick }: Props) {
  return (
    <Popover
      label={`Move ${id} to`}
      align="end"
      className="w-60 py-1.5"
      trigger={(trigger) => (
        <Button
          {...trigger}
          data-move
          variant="ghost"
          size="sm"
          icon="dots"
          aria-label={`Move ${id} to…`}
          className="relative z-10"
        />
      )}
    >
      <p className="px-3 pt-1 pb-1.5 text-label text-text-2">Move to</p>
      <ul>
        {moves.map((move) => (
          <li key={move.action}>
            <button
              type="button"
              onClick={(event) => {
                event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover();
                onPick(move);
              }}
              className="flex min-h-10 w-full cursor-pointer items-center px-3 text-left text-body text-text hover:bg-subtle"
            >
              {choice(move)}
            </button>
          </li>
        ))}
      </ul>
    </Popover>
  );
}
