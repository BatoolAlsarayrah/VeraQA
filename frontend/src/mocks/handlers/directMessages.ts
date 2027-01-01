import { z } from 'zod';

import { api, created, fail } from '../api';
import { type DirectMessageRecord } from '../db';
import { notify } from '../log';
import { body, inProject, person } from '../rules';

const listRoute = '/projects/:projectId/direct-messages';
const chatRoute = '/projects/:projectId/direct-messages/:userId';
const Body = z.object({ body: z.string().trim().min(1).max(2000) });

function presenceOf(db: Parameters<typeof inProject>[0]['db'], userId: string) {
  const presence = db.presence?.[userId];
  return presence && Date.now() - Date.parse(presence.lastSeen) < 5 * 60_000
    ? presence.status
    : 'offline';
}

function conversation(db: Parameters<typeof inProject>[0]['db'], entry: DirectMessageRecord) {
  const sender = person(db, entry.senderId);
  return {
    id: entry.id,
    body: entry.body,
    at: entry.at,
    actor: {
      type: 'person' as const,
      id: sender.id,
      name: sender.name,
      presence: presenceOf(db, sender.id),
    },
  };
}

function checkRecipient(db: Parameters<typeof inProject>[0]['db'], projectId: string, meId: string, userId: string) {
  if (userId === meId || !db.memberships.some((entry) => entry.projectId === projectId && entry.personId === userId)) {
    throw fail(404, 'not_found', 'Project member not found.');
  }
  return person(db, userId);
}

export const directMessageHandlers = [
  api.get(listRoute, ({ db, params, url, request }) => {
    const { me, projectId } = inProject({ request, params, url, db });
    const entries = (db.directMessages ?? []).filter((entry) => entry.projectId === projectId && (entry.senderId === me.id || entry.recipientId === me.id));
    const items = db.memberships
      .filter((entry) => entry.projectId === projectId && entry.personId !== me.id)
      .map((entry) => {
        const member = person(db, entry.personId);
        const pair = entries.filter((message) =>
          (message.senderId === me.id && message.recipientId === member.id) ||
          (message.senderId === member.id && message.recipientId === me.id),
        );
        const last = pair.at(-1);
        return {
          id: member.id,
          name: member.name,
          presence: presenceOf(db, member.id),
          lastMessage: last?.body ?? null,
          at: last?.at ?? null,
          unreadCount: pair.filter((message) => message.recipientId === me.id && message.readAt === null).length,
        };
      })
      .sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '') || a.name.localeCompare(b.name));
    return { items };
  }),
  api.get(chatRoute, ({ db, params, url, request }) => {
    const { me, projectId } = inProject({ request, params, url, db });
    const other = checkRecipient(db, projectId, me.id, params.userId ?? '');
    const entries = (db.directMessages ?? []).filter((entry) =>
      entry.projectId === projectId &&
      ((entry.senderId === me.id && entry.recipientId === other.id) ||
        (entry.senderId === other.id && entry.recipientId === me.id)),
    );
    for (const entry of entries) {
      if (entry.senderId === other.id && entry.recipientId === me.id) entry.readAt = new Date().toISOString();
    }
    return { items: entries.map((entry) => conversation(db, entry)) };
  }),
  api.post(chatRoute, async ({ db, params, url, request }) => {
    const { me, projectId } = inProject({ request, params, url, db });
    const other = checkRecipient(db, projectId, me.id, params.userId ?? '');
    const input = await body(request, Body);
    const entry: DirectMessageRecord = {
      id: `dm-${crypto.randomUUID()}`,
      projectId,
      senderId: me.id,
      recipientId: other.id,
      context: 'project',
      itemId: null,
      body: input.body,
      at: new Date().toISOString(),
      readAt: null,
    };
    (db.directMessages ??= []).push(entry);
    notify(db, {
      personId: other.id,
      projectId,
      title: 'New direct message',
      detail: input.body.slice(0, 180),
      actor: { type: 'person', id: me.id },
      target: { type: 'direct-messages', id: me.id },
    });
    return created(conversation(db, entry));
  }),
];
