import { queryOptions } from '@tanstack/react-query';

import { keys, queryClient, request, settled } from '@/lib';
import { Defect, type DefectInput, DefectSummary, list } from '@/types';

import { heldKey } from './held';
import type { Action } from './moves';

const base = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/defects`;

export const defectsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'defects'],
    queryFn: () => request(base(projectId), list(DefectSummary)),
  });

// A move made on the board just before opening the defect may still be on its way; reading before
// it lands would show the old status.
export const defectQuery = (projectId: string, id: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'defects', id],
    queryFn: async () => {
      await settled(heldKey(projectId, id));
      return request(`${base(projectId)}/${encodeURIComponent(id)}`, Defect);
    },
  });

export async function reportDefect(projectId: string, input: DefectInput) {
  const defect = await request(base(projectId), Defect, { method: 'POST', body: input });
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return defect;
}

function call(action: Action, note: string | null) {
  switch (action) {
    case 'mark-fixed':
    case 'reopen':
      return { path: action, body: { note } };
    case 'mark-invalid':
      return { path: action, body: { reason: note } };
    case 'retest-passed':
      return { path: 'retest', body: { outcome: 'passed', note: null } };
    case 'retest-failed':
      return { path: 'retest', body: { outcome: 'failed', note } };
    default:
      return { path: action, body: undefined };
  }
}

export async function act(projectId: string, id: string, action: Action, note: string | null) {
  const { path, body } = call(action, note);
  try {
    const defect = await request(`${base(projectId)}/${encodeURIComponent(id)}/${path}`, Defect, {
      method: 'POST',
      body,
      keepalive: true,
    });
    const summary = DefectSummary.parse(defect);
    queryClient.setQueryData(
      defectsQuery(projectId).queryKey,
      (data) => data && { items: data.items.map((item) => (item.id === id ? summary : item)) },
    );
    return defect;
  } finally {
    void queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  }
}
