import type { ActivityEntry } from '@/types';

import { api, fail } from '../api';
import type { ActivityRecord, Db } from '../db';
import { actor, inProject } from '../rules';

export function activityView(db: Db, record: ActivityRecord): ActivityEntry {
  return {
    id: record.id,
    at: record.at,
    actor: actor(db, record.actor),
    type: record.type,
    action: record.action,
    item: record.item,
    count: record.count,
  };
}

export function recent(db: Db, projectId: string) {
  return db.activity
    .filter((entry) => entry.projectId === projectId)
    .sort((a, b) => b.at.localeCompare(a.at));
}

const LIMIT = 50;

export const activityHandlers = [
  api.get('/projects/:projectId/activity', (context) => {
    const { projectId } = inProject(context, 'manage');
    const query = context.url.searchParams;
    const personId = query.get('person');
    const type = query.get('type');
    const cursor = query.get('cursor');
    const limit = Number(query.get('limit') ?? LIMIT);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw fail(422, 'validation', 'limit must be a whole number from 1 to 100.');
    }
    const matching = recent(context.db, projectId).filter(
      (entry) =>
        (!personId ||
          (personId === 'ai'
            ? entry.actor.type === 'ai'
            : entry.actor.type === 'person' && entry.actor.id === personId)) &&
        (!type || entry.type === type),
    );
    const start = cursor ? matching.findIndex((entry) => entry.id === cursor) + 1 : 0;
    if (cursor && start === 0) {
      throw fail(422, 'validation', 'That page of activity is gone. Reload to see the latest.');
    }
    const page = matching.slice(start, start + limit);
    const more = start + limit < matching.length;
    return {
      items: page.map((entry) => activityView(context.db, entry)),
      nextCursor: more ? (page.at(-1)?.id ?? null) : null,
    };
  }),
];
