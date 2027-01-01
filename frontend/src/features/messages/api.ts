import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { keys,request } from '@/lib';
import { Timestamp } from '@/types';

export const MessageContext = z.enum(['project', 'requirement', 'scenario', 'test-case', 'defect']);
export type MessageContext = z.infer<typeof MessageContext>;
export const PresenceStatus = z.enum(['available', 'busy', 'away', 'do-not-disturb', 'offline']);
export type PresenceStatus = z.infer<typeof PresenceStatus>;

const MessageActor = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('person'),
    id: z.string().min(1),
    name: z.string().min(1),
    presence: PresenceStatus,
  }),
  z.object({ type: z.literal('ai') }),
]);

export const Message = z.object({
  id: z.string().min(1),
  body: z.string(),
  at: Timestamp,
  actor: MessageActor,
});
export type Message = z.infer<typeof Message>;
const list = z.object({ items: z.array(Message) });

const path = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/messages`;
const queryKey = (projectId: string, context: MessageContext, itemId?: string) =>
  [...keys.project(projectId), 'messages', context, itemId ?? null] as const;

export const messagesQuery = (projectId: string, context: MessageContext = 'project', itemId?: string) =>
  queryOptions({
    queryKey: queryKey(projectId, context, itemId),
    queryFn: () => request(path(projectId), list, { query: { context, itemId } }),
    refetchInterval: 10_000,
    refetchOnWindowFocus: 'always' as const,
  });

export function sendMessage(projectId: string, context: MessageContext, itemId: string | undefined, body: string) {
  return request(path(projectId), Message, {
    method: 'POST',
    query: { context, itemId },
    body: { body },
  });
}

export function messageKey(projectId: string, context: MessageContext, itemId?: string) {
  return queryKey(projectId, context, itemId);
}

const presencePath = (projectId: string) => `/projects/${encodeURIComponent(projectId)}/presence`;
const PresenceList = z.object({
  items: z.array(z.object({ id: z.string(), name: z.string(), status: PresenceStatus })),
});

export const presenceQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'presence'],
    queryFn: () => request(presencePath(projectId), PresenceList),
    refetchInterval: 15_000,
    refetchOnWindowFocus: 'always' as const,
  });

export function updatePresence(projectId: string, status: Exclude<PresenceStatus, 'offline'>) {
  return request(presencePath(projectId), PresenceList, { method: 'POST', body: { status } });
}

const directPath = (projectId: string, userId?: string) =>
  `/projects/${encodeURIComponent(projectId)}/direct-messages${userId ? `/${encodeURIComponent(userId)}` : ''}`;
const DirectContact = z.object({
  id: z.string(),
  name: z.string(),
  presence: PresenceStatus,
  lastMessage: z.string().nullable(),
  at: Timestamp.nullable(),
  unreadCount: z.number().int().nonnegative(),
});
const DirectContacts = z.object({ items: z.array(DirectContact) });
const DirectConversation = z.object({ items: z.array(Message) });

export const directContactsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'direct-messages', 'contacts'],
    queryFn: () => request(directPath(projectId), DirectContacts),
    refetchInterval: 15_000,
    refetchOnWindowFocus: 'always' as const,
  });

export const directConversationQuery = (projectId: string, userId: string) =>
  queryOptions({
    queryKey: [...keys.project(projectId), 'direct-messages', userId],
    queryFn: () => request(directPath(projectId, userId), DirectConversation),
    refetchInterval: 10_000,
    refetchOnMount: 'always' as const,
    refetchOnWindowFocus: 'always' as const,
  });

export function sendDirectMessage(projectId: string, userId: string, body: string) {
  return request(directPath(projectId, userId), Message, {
    method: 'POST',
    body: { body },
  });
}
