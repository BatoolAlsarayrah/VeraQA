import { queryOptions } from '@tanstack/react-query';

import { keys, queryClient, request } from '@/lib';
import { list, Run, RunSummary } from '@/types';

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
  queryClient.setQueryData(runQuery(projectId, number).queryKey, run);
  await queryClient.invalidateQueries({ queryKey: keys.project(projectId) });
  return run;
}
