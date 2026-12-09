import { useSyncExternalStore } from 'react';

import type { DefectStatus, DefectSummary } from '@/types';

type Entry = { token: number; status: DefectStatus; at: string };

// Moves waiting on their Undo toast live here rather than in the query cache, so a refetch can't
// put a card back while its request is still held.
let entries = new Map<string, Entry[]>();
let count = 0;
const listeners = new Set<() => void>();

const keyOf = (projectId: string, id: string) => `${projectId}/${id}`;

export const heldKey = (projectId: string, id: string) => `defect-${projectId}-${id}`;

function change(next: Map<string, Entry[]>) {
  entries = next;
  for (const listener of listeners) listener();
}

export function place(projectId: string, id: string, status: DefectStatus) {
  const token = ++count;
  const key = keyOf(projectId, id);
  const next = new Map(entries);
  next.set(key, [...(next.get(key) ?? []), { token, status, at: new Date().toISOString() }]);
  change(next);
  return () => {
    const left = (entries.get(key) ?? []).filter((entry) => entry.token !== token);
    const after = new Map(entries);
    if (left.length) after.set(key, left);
    else after.delete(key);
    change(after);
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useHeld(projectId: string) {
  const all = useSyncExternalStore(subscribe, () => entries);
  return <T extends DefectSummary>(defect: T): T => {
    const entry = all.get(keyOf(projectId, defect.id))?.at(-1);
    return entry ? { ...defect, status: entry.status, updatedAt: entry.at } : defect;
  };
}
