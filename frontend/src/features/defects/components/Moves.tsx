import { type ReactNode, useEffect, useState } from 'react';

import { FormError } from '@/components/ui';
import { useProject, useSession } from '@/hooks';
import type { DefectStatus } from '@/types';

import { BoardContext, useBoard } from '../board';
import { allowed } from '../moves';
import { useMove } from '../useMove';
import { NoteDialog } from './NoteDialog';

type Moved = { id: string; status: DefectStatus };

type Props = {
  projectId: string;
  children: ReactNode;
};

// A moved card remounts in its new column, so focus follows it to its Move button, or its link
// once nothing is left to move. A card folded away into Closed or Invalid, or off the phone's
// current tab, hands focus to that row's Show button or the tab.
function refocus({ id, status }: Moved) {
  const card = document.querySelector(`[data-defect="${CSS.escape(id)}"]`);
  const target =
    card?.querySelector<HTMLElement>('[data-move]') ??
    card?.querySelector<HTMLElement>('a') ??
    document.querySelector<HTMLElement>(`[data-fold="${status}"]`) ??
    document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
  target?.focus();
}

export function Moves({ projectId, children }: Props) {
  const board = useBoard();
  const { user } = useSession();
  const capabilities = useProject()?.capabilities ?? [];
  const [moved, setMoved] = useState<Moved | null>(null);
  const move = useMove(projectId, (id, status) => setMoved({ id, status }));

  useEffect(() => {
    if (moved) refocus(moved);
  }, [moved]);

  const value = {
    ...board,
    movesFor: (defect: Parameters<typeof allowed>[0]) =>
      allowed(defect, (capability) => capabilities.includes(capability), user.id),
    pick: move.start,
  };

  return (
    <BoardContext value={value}>
      <FormError message={move.error} />
      {children}
      <p role="status" className="sr-only">
        {move.notice}
      </p>
      <NoteDialog ask={move.asking?.ask ?? null} onCancel={move.cancel} onConfirm={move.confirm} />
    </BoardContext>
  );
}
