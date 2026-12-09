import {
  type Announcements,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { type ReactNode, useState } from 'react';
import { createPortal } from 'react-dom';

import type { DefectStatus, DefectSummary } from '@/types';

import { BoardContext, type Drag, type Drop, useBoard } from '../board';
import { label } from '../words';
import { CardFace } from './CardFace';

const statusOf = (id: unknown) => String(id) as DefectStatus;
const defectOf = (data: { current?: Record<string, unknown> } | undefined) =>
  data?.current?.defect as DefectSummary | undefined;

export function DragLayer({ children }: { children: ReactNode }) {
  const board = useBoard();
  const [active, setActive] = useState<DefectSummary | null>(null);
  const targets = active ? board.movesFor(active).map((move) => move.to) : [];
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  function useDrag(defect: DefectSummary): Drag {
    const { setNodeRef, listeners, isDragging } = useDraggable({
      id: defect.id,
      data: { defect },
      disabled: board.movesFor(defect).length === 0,
    });
    return { node: setNodeRef, listeners, dragging: isDragging };
  }

  function useDrop(status: DefectStatus): Drop {
    const { setNodeRef, isOver } = useDroppable({ id: status });
    if (!active || status === active.status) return { node: setNodeRef, state: 'idle' };
    if (!targets.includes(status)) return { node: setNodeRef, state: 'refused' };
    return { node: setNodeRef, state: isOver ? 'over' : 'valid' };
  }

  function reach(defect: DefectSummary | undefined, over: unknown) {
    if (!defect || over === undefined) return null;
    const to = statusOf(over);
    return board.movesFor(defect).find((move) => move.to === to) ?? null;
  }

  const announcements: Announcements = {
    onDragStart: ({ active: item }) => `Picked up ${String(item.id)}.`,
    onDragOver: ({ active: item, over }) => {
      if (!over) return `${String(item.id)} is not over a column.`;
      const fits = reach(defectOf(item.data), over.id);
      return fits
        ? `${String(item.id)} is over ${label(statusOf(over.id))}.`
        : `${String(item.id)} can’t move to ${label(statusOf(over.id))}.`;
    },
    onDragEnd: ({ active: item, over }) => {
      const defect = defectOf(item.data);
      if (over && reach(defect, over.id)) return undefined;
      return `${String(item.id)} stays in ${defect ? label(defect.status) : 'its column'}.`;
    },
    onDragCancel: ({ active: item }) => `${String(item.id)} was put back.`,
  };

  function start({ active: item }: DragStartEvent) {
    setActive(defectOf(item.data) ?? null);
  }

  function end({ active: item, over }: DragEndEvent) {
    setActive(null);
    const defect = defectOf(item.data);
    const move = reach(defect, over?.id);
    if (defect && move) board.pick(defect, move);
  }

  return (
    <BoardContext value={{ ...board, useDrag, useDrop }}>
      <DndContext
        sensors={sensors}
        onDragStart={start}
        onDragEnd={end}
        onDragCancel={() => setActive(null)}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable: 'To move a defect with the keyboard, use its Move to… button.',
          },
        }}
      >
        {children}
        {/* The page settle animation leaves a transform on main, which would offset the fixed overlay. */}
        {createPortal(
          <DragOverlay dropAnimation={null}>
            {active && (
              <div className="flex rotate-1 cursor-grabbing flex-col gap-2 rounded-sm border border-border bg-surface p-3 shadow-pop">
                <CardFace
                  defect={active}
                  title={
                    <p className="line-clamp-2 text-body font-medium text-text">{active.title}</p>
                  }
                />
              </div>
            )}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>
    </BoardContext>
  );
}
