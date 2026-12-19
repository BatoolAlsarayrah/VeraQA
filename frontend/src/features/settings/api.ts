import { queryOptions, useMutation } from '@tanstack/react-query';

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

type Change = Pick<SettingsInput, 'rules' | 'ai' | 'language'>;

export function useSetting(projectId: string) {
  const { queryKey } = settingsQuery(projectId);
  const mutationKey = [...queryKey, 'save'];

  return useMutation({
    mutationKey,
    mutationFn: (change: Change) =>
      request(path(projectId), Settings, { method: 'PATCH', body: change }),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(
        queryKey,
        (current) =>
          current && {
            ...current,
            language: change.language ?? current.language,
            rules: { ...current.rules, ...change.rules },
            ai: { ...current.ai, ...change.ai },
          },
      );
      return { before };
    },
    onError: (_, __, context) => queryClient.setQueryData(queryKey, context?.before),
    onSuccess: async (settings, change) => {
      // A reply from an earlier switch would undo one flipped after it, so only the last one lands.
      if (queryClient.isMutating({ mutationKey }) === 1)
        queryClient.setQueryData(queryKey, settings);
      // Review rules change what people can do, which the session's capabilities carry.
      if (change.rules) await queryClient.invalidateQueries({ queryKey: keys.session });
    },
  });
}
