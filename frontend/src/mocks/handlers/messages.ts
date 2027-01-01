import { z } from 'zod';

import { MessageContext } from '@/features/messages/api';

import { api, created, fail } from '../api';
import { type MessageRecord } from '../db';
import { notify } from '../log';
import { body, can, inProject, person } from '../rules';

const route = '/projects/:projectId/messages';
const MessageInput = z.object({ body: z.string().trim().min(1).max(2000) });

function readContext(url: URL) {
  const parsed = MessageContext.safeParse(url.searchParams.get('context') ?? 'project');
  if (!parsed.success) throw fail(422, 'invalid_context', 'Choose a valid project item.');
  const context = parsed.data;
  const itemId = url.searchParams.get('itemId');
  if ((context === 'project' && itemId) || (context !== 'project' && !itemId)) {
    throw fail(422, 'invalid_context', 'Choose a valid project item.');
  }
  return { context, itemId };
}

function matchesItem(db: Parameters<typeof inProject>[0]['db'], projectId: string, context: string, itemId: string) {
  if (context === 'requirement') return db.requirements.some((item) => item.projectId === projectId && item.id === itemId);
  if (context === 'scenario') return db.scenarios.some((item) => item.projectId === projectId && item.id === itemId);
  if (context === 'test-case') return db.testCases.some((item) => item.projectId === projectId && item.id === itemId);
  if (context === 'defect') return db.defects.some((item) => item.projectId === projectId && item.id === itemId);
  return false;
}

function view(db: Parameters<typeof inProject>[0]['db'], entry: MessageRecord) {
  const sender = person(db, entry.senderId);
  const presence = db.presence?.[entry.senderId];
  const online = presence && Date.now() - Date.parse(presence.lastSeen) < 5 * 60_000;
  return {
    id: entry.id,
    body: entry.body,
    at: entry.at,
    actor: {
      type: 'person' as const,
      id: sender.id,
      name: sender.name,
      presence: online ? (presence?.status ?? 'available') : 'offline',
    },
  };
}

export const messageHandlers = [
  api.get(route, ({ db, params, url, request }) => {
    const { me, member, projectId } = inProject({ request, params, url, db });
    const { context, itemId } = readContext(url);
    if (context !== 'project' && context !== 'defect' && !can(member, 'workspace')) {
      throw fail(403, 'forbidden', 'Your role in this project does not allow that.');
    }
    if (context !== 'project' && itemId && !matchesItem(db, projectId, context, itemId)) {
      throw fail(404, 'not_found', 'Project item not found.');
    }
    if (context === 'defect' && itemId && !can(member, 'workspace')) {
      const defect = db.defects.find((item) => item.projectId === projectId && item.id === itemId);
      if (defect?.assigneeId !== me.id && defect?.reporterId !== me.id) {
        throw fail(404, 'not_found', 'Project item not found.');
      }
    }
    return {
      items: (db.messages ?? [])
        .filter((entry) => entry.projectId === projectId && entry.context === context && entry.itemId === itemId)
        .map((entry) => view(db, entry)),
    };
  }),
  api.post(route, async ({ db, params, url, request }) => {
    const { me, member, projectId } = inProject({ request, params, url, db });
    const { context, itemId } = readContext(url);
    if (context !== 'project' && context !== 'defect' && !can(member, 'workspace')) {
      throw fail(403, 'forbidden', 'Your role in this project does not allow that.');
    }
    if (context !== 'project' && itemId && !matchesItem(db, projectId, context, itemId)) {
      throw fail(404, 'not_found', 'Project item not found.');
    }
    if (context === 'defect' && itemId && !can(member, 'workspace')) {
      const defect = db.defects.find((item) => item.projectId === projectId && item.id === itemId);
      if (defect?.assigneeId !== me.id && defect?.reporterId !== me.id) {
        throw fail(404, 'not_found', 'Project item not found.');
      }
    }
    const input = await body(request, MessageInput);
    const entry: MessageRecord = {
      id: `msg-${crypto.randomUUID()}`,
      projectId,
      senderId: me.id,
      context,
      itemId,
      body: input.body,
      at: new Date().toISOString(),
    };
    (db.messages ??= []).push(entry);
    for (const membership of db.memberships) {
      if (membership.projectId === projectId && membership.personId !== me.id) {
        notify(db, {
          personId: membership.personId,
          projectId,
          title: context === 'project' ? 'New project message' : `New comment on ${itemId}`,
          detail: input.body.slice(0, 180),
          actor: { type: 'person', id: me.id },
          target: { type: context === 'project' ? 'messages' : context, id: itemId },
        });
      }
    }
    return created(view(db, entry));
  }),
];
