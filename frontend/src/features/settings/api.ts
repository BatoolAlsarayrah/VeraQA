import { queryOptions, useMutation } from '@tanstack/react-query';

import { keys, none, queryClient, request } from '@/lib';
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

export async function saveProjectImage(projectId: string, file: File) {
  const form = new FormData();
  form.append('image', file);
  await request(`/projects/${encodeURIComponent(projectId)}/image`, none, { method: 'POST', form });
  window.dispatchEvent(new CustomEvent('veraqa:project-image-updated', { detail: { projectId } }));
}

export async function transfer(projectId: string, memberId: string) {
  await request(`/projects/${encodeURIComponent(projectId)}/transfer`, none, {
    method: 'POST',
    body: { memberId },
  });
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: keys.session }),
    queryClient.invalidateQueries({ queryKey: keys.project(projectId) }),
  ]);
}

export async function deleteProject(projectId: string, confirmName: string) {
  await request(`/projects/${encodeURIComponent(projectId)}`, none, {
    method: 'DELETE',
    body: { confirmName },
  });
}

export function forget(projectId: string) {
  queryClient.removeQueries({ queryKey: keys.project(projectId) });
  queryClient.removeQueries({ queryKey: keys.notifications(projectId) });
  void queryClient.invalidateQueries({ queryKey: keys.session });
  void queryClient.invalidateQueries({ queryKey: keys.projects, exact: true });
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
