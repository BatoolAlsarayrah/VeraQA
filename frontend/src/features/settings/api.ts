import { queryOptions } from '@tanstack/react-query';

import { keys, queryClient, request } from '@/lib';
import { Settings, type SettingsInput } from '@/types';

const path = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/settings`;

export const settingsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'settings'],
    queryFn: () => request(path(projectId), Settings),
  });

export async function saveSettings(projectId: string, input: SettingsInput) {
  const settings = await request(path(projectId), Settings, { method: 'PATCH', body: input });
  queryClient.setQueryData(settingsQuery(projectId).queryKey, settings);
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: keys.session }),
    queryClient.invalidateQueries({ queryKey: keys.projects, exact: true }),
  ]);
  return settings;
}
