import type { DraggableSyntheticListeners } from '@dnd-kit/core';
import { createContext, use } from 'react';

import type { DefectStatus, DefectSummary } from '@/types';

import type { Move } from './moves';

type Ref = (element: HTMLElement | null) => void;

export type Drag = { node?: Ref; listeners?: DraggableSyntheticListeners; dragging: boolean };
export type Drop = { node?: Ref; state: 'idle' | 'valid' | 'over' | 'refused' };

type Board = {
  movesFor: (defect: DefectSummary) => Move[];
  pick: (defect: DefectSummary, move: Move) => void;
  // Swapped for dnd-kit's hooks once the drag layer loads; each mount keeps the one it started with.
  useDrag: (defect: DefectSummary) => Drag;
  useDrop: (status: DefectStatus) => Drop;
};

export const BoardContext = createContext<Board>({
  movesFor: () => [],
  pick: () => undefined,
  useDrag: () => ({ dragging: false }),
  useDrop: () => ({ state: 'idle' }),
});

export const useBoard = () => use(BoardContext);
