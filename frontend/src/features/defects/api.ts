import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { keys, queryClient, request, settled } from '@/lib';
import {
  Attachment,
  type BlockedReason,
  Defect,
  type DefectInput,
  DefectSummary,
  list,
  Severity,
} from '@/types';

import { heldKey } from './held';
import type { Action } from './moves';

const base = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/defects`;

const DefectDraft = z.object({
  draft: z.object({
    title: z.string().min(1),
    description: z.string().trim().min(1),
    severity: Severity,
    expected: z.string().nullable(),
    actual: z.string().nullable(),
  }),
});

export type DefectDraftInput = {
  source: {
    run: number;
    testCaseId: string;
    step: number;
    result: 'failed' | 'blocked';
    reason?: BlockedReason;
  };
  actualNote?: string;
};

export async function draftDefect(projectId: string, input: DefectDraftInput) {
  const result = await request(`${base(projectId)}/draft`, DefectDraft, {
    method: 'POST',
    body: input,
  });
  return result.draft;
}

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

export async function attach(projectId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  return request(`/projects/${encodeURIComponent(projectId)}/attachments`, Attachment, {
    method: 'POST',
    form,
  });
}

export async function addDefectEvidence(projectId: string, defectId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  const attachment = await request(
    `/projects/${encodeURIComponent(projectId)}/attachments`,
    Attachment,
    {
      method: 'POST',
      form,
      query: { defectId },
    },
  );
  await queryClient.invalidateQueries({
    queryKey: defectQuery(projectId, defectId).queryKey,
  });
  return attachment;
}

export async function removeDefectEvidence(
  projectId: string,
  defectId: string,
  attachmentId: string,
) {
  await request(
    `/projects/${encodeURIComponent(projectId)}/attachments/${encodeURIComponent(attachmentId)}`,
    z.void(),
    { method: 'DELETE' },
  );
  await queryClient.invalidateQueries({
    queryKey: defectQuery(projectId, defectId).queryKey,
  });
}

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

// The answer is the whole defect, so the board and the defect's page both take it at once.
async function send(projectId: string, id: string, path: string, body: unknown) {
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
    queryClient.setQueryData(defectQuery(projectId, id).queryKey, defect);
    return defect;
  } finally {
    void queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  }
}

export function act(projectId: string, id: string, action: Action, note: string | null) {
  const { path, body } = call(action, note);
  return send(projectId, id, path, body);
}

export function assign(projectId: string, id: string, assigneeId: string) {
  return send(projectId, id, 'assign', { assigneeId });
}
