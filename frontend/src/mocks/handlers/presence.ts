import { z } from 'zod';

import { api } from '../api';
import { body, inProject, person } from '../rules';

const route = '/projects/:projectId/presence';
const Status = z.enum(['available', 'busy', 'away', 'do-not-disturb']);

function statusOf(db: Parameters<typeof inProject>[0]['db'], personId: string) {
  const record = db.presence?.[personId];
  if (!record || Date.now() - Date.parse(record.lastSeen) >= 5 * 60_000) return 'offline' as const;
  return record.status;
}

function result(db: Parameters<typeof inProject>[0]['db'], projectId: string) {
  return {
    items: db.memberships
      .filter((membership) => membership.projectId === projectId)
      .map((membership) => {
        const member = person(db, membership.personId);
        return { id: member.id, name: member.name, status: statusOf(db, member.id) };
      }),
  };
}

export const presenceHandlers = [
  api.get(route, ({ db, params, url, request }) => {
    const { me, projectId } = inProject({ request, params, url, db });
    const presence = (db.presence ??= {});
    const current = presence[me.id] ?? { status: 'available' as const, lastSeen: new Date().toISOString() };
    current.lastSeen = new Date().toISOString();
    presence[me.id] = current;
    return result(db, projectId);
  }),
  api.post(route, async ({ db, params, url, request }) => {
    const { me, projectId } = inProject({ request, params, url, db });
    const input = await body(request, z.object({ status: Status }));
    (db.presence ??= {})[me.id] = { status: input.status, lastSeen: new Date().toISOString() };
    return result(db, projectId);
  }),
];
