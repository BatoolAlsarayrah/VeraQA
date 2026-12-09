import { queryOptions } from '@tanstack/react-query';

import { keys, none, queryClient, request } from '@/lib';
import {
  Attachment,
  list,
  type ResultInput,
  Run,
  type RunInput,
  RunSummary,
  RunTest,
} from '@/types';

const runs = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/runs`;

export const runsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'runs'],
    queryFn: () => request(runs(projectId), list(RunSummary)),
  });

export const runQuery = (projectId: string, number: number) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'runs', number],
    queryFn: () => request(`${runs(projectId)}/${String(number)}`, Run),
  });

export async function addToRun(projectId: string, number: number, testCaseIds: string[]) {
  const run = await request(`${runs(projectId)}/${String(number)}/entries`, Run, {
    method: 'POST',
    body: { testCaseIds },
  });
  return saved(projectId, run);
}

async function saved(projectId: string, run: Run) {
  queryClient.setQueryData(runQuery(projectId, run.number).queryKey, run);
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return run;
}

export async function reassign(
  projectId: string,
  number: number,
  testCaseId: string,
  assigneeId: string | null,
) {
  const run = await request(
    `${runs(projectId)}/${String(number)}/entries/${encodeURIComponent(testCaseId)}`,
    Run,
    { method: 'PATCH', body: { assigneeId } },
  );
  return saved(projectId, run);
}

export async function closeRun(projectId: string, number: number) {
  const run = await request(`${runs(projectId)}/${String(number)}`, Run, {
    method: 'PATCH',
    body: { status: 'closed' },
  });
  return saved(projectId, run);
}

export async function startRun(projectId: string, input: RunInput) {
  const run = await request(runs(projectId), Run, { method: 'POST', body: input });
  return saved(projectId, run);
}

const test = (projectId: string, number: number, testCaseId: string) =>
  `${runs(projectId)}/${String(number)}/tests/${encodeURIComponent(testCaseId)}`;

export const runTestQuery = (projectId: string, number: number, testCaseId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'runs', number, testCaseId],
    queryFn: () => request(test(projectId, number, testCaseId), RunTest),
  });

export async function saveResult(
  projectId: string,
  number: number,
  testCaseId: string,
  input: ResultInput,
) {
  const result = await request(`${test(projectId, number, testCaseId)}/result`, RunTest, {
    method: 'PUT',
    body: input,
  });
  queryClient.setQueryData(runTestQuery(projectId, number, testCaseId).queryKey, result);
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return result;
}

function setEvidence(
  projectId: string,
  number: number,
  testCaseId: string,
  change: (evidence: Attachment[]) => Attachment[],
) {
  queryClient.setQueryData(runTestQuery(projectId, number, testCaseId).queryKey, (test) =>
    test ? { ...test, evidence: change(test.evidence) } : test,
  );
}

export async function attachEvidence(
  projectId: string,
  number: number,
  testCaseId: string,
  file: File,
) {
  const form = new FormData();
  form.append('file', file);
  const attachment = await request(`${test(projectId, number, testCaseId)}/evidence`, Attachment, {
    method: 'POST',
    form,
  });
  setEvidence(projectId, number, testCaseId, (evidence) => [...evidence, attachment]);
  return attachment;
}

async function removeEvidence(projectId: string, number: number, testCaseId: string, id: string) {
  await request(`${test(projectId, number, testCaseId)}/evidence/${encodeURIComponent(id)}`, none, {
    method: 'DELETE',
    keepalive: true,
  });
}

// The screenshot leaves the list at once, but the DELETE waits for the Undo toast to close, so
// Undo needs no restore endpoint. Hiding or closing the tab sends it at once; keepalive lets it
// outlive the page.
export function removeLater(
  projectId: string,
  number: number,
  testCaseId: string,
  file: Attachment,
  onFlush: (sending: Promise<void>) => void,
) {
  const key = runTestQuery(projectId, number, testCaseId).queryKey;
  const at = queryClient.getQueryData(key)?.evidence.findIndex((item) => item.id === file.id) ?? -1;
  let waiting = true;

  const settle = () => {
    waiting = false;
    window.removeEventListener('pagehide', flush);
    document.removeEventListener('visibilitychange', hidden);
  };

  async function send() {
    if (!waiting) return;
    settle();
    try {
      await removeEvidence(projectId, number, testCaseId, file.id);
    } catch (failure) {
      await queryClient.invalidateQueries({ queryKey: key });
      throw failure;
    }
  }

  function flush() {
    if (waiting) onFlush(send());
  }

  function hidden() {
    if (document.visibilityState === 'hidden') flush();
  }

  function undo() {
    if (!waiting) return;
    settle();
    setEvidence(projectId, number, testCaseId, (evidence) => {
      const next = [...evidence];
      next.splice(at < 0 ? next.length : Math.min(at, next.length), 0, file);
      return next;
    });
  }

  setEvidence(projectId, number, testCaseId, (evidence) =>
    evidence.filter((item) => item.id !== file.id),
  );
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', hidden);
  return { send, undo };
}
