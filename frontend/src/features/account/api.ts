import { queryOptions, useMutation } from '@tanstack/react-query';

import { keys, none, queryClient, request } from '@/lib';
import {
  type NotificationKey,
  NotificationSettings,
  type PasswordInput,
  type ProfileInput,
  type Session,
  User,
} from '@/types';

const settingsKey = [...keys.session, 'email-settings'];

export const settingsQuery = queryOptions({
  queryKey: settingsKey,
  queryFn: () => request('/account/notification-settings', NotificationSettings),
});

export async function saveProfile(input: ProfileInput) {
  const user = await request('/account/profile', User, { method: 'PATCH', body: input });
  queryClient.setQueryData<Session>(keys.session, (session) => session && { ...session, user });
  return user;
}

export async function saveAvatar(file: File) {
  const form = new FormData();
  form.append('avatar', file);
  await request('/account/avatar', none, { method: 'POST', form });
}

export function changePassword(input: PasswordInput) {
  return request('/account/password', none, { method: 'POST', body: input });
}

export function useEmailSetting() {
  return useMutation({
    mutationFn: ({ key, on }: { key: NotificationKey; on: boolean }) =>
      request('/account/notification-settings', NotificationSettings, {
        method: 'PUT',
        body: { email: { [key]: on } },
      }),
    onMutate: ({ key, on }) => {
      const before = queryClient.getQueryData<NotificationSettings>(settingsKey);
      queryClient.setQueryData<NotificationSettings>(settingsKey, (current) => ({
        email: { ...current?.email, [key]: on },
      }));
      return { before };
    },
    onError: (_, __, context) => queryClient.setQueryData(settingsKey, context?.before),
    onSuccess: (settings) => queryClient.setQueryData(settingsKey, settings),
  });
}
