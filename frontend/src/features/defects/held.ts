import { useSyncExternalStore } from 'react';

import type { DefectSummary } from '@/types';

export type Change = Partial<Pick<DefectSummary, 'status' | 'assignee'>>;

type Entry = { token: number; change: Change; at: string };

// Moves and reassignments waiting on their Undo toast live here rather than in the query cache, so a refetch can't
// put a card back while its request is still held.
let entries = new Map<string, Entry[]>();
let count = 0;
const listeners = new Set<() => void>();

const keyOf = (projectId: string, id: string) => `${projectId}/${id}`;

export const heldKey = (projectId: string, id: string) => `defect-${projectId}-${id}`;

function update(next: Map<string, Entry[]>) {
  entries = next;
  for (const listener of listeners) listener();
}

export function place(projectId: string, id: string, change: Change) {
  const token = ++count;
  const key = keyOf(projectId, id);
  const next = new Map(entries);
  next.set(key, [...(next.get(key) ?? []), { token, change, at: new Date().toISOString() }]);
  update(next);
  return () => {
    const left = (entries.get(key) ?? []).filter((entry) => entry.token !== token);
    const after = new Map(entries);
    if (left.length) after.set(key, left);
    else after.delete(key);
    update(after);
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useHeld(projectId: string) {
  const all = useSyncExternalStore(subscribe, () => entries);
  return <T extends DefectSummary>(defect: T): T => {
    const held = all.get(keyOf(projectId, defect.id)) ?? [];
    return held.reduce(
      (shown, entry) => ({ ...shown, ...entry.change, updatedAt: entry.at }),
      defect,
    );
  };
}
