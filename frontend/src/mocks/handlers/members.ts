import { InviteInput, type Member, RoleInput } from '@/types';

import { api, fail } from '../api';
import type { Db } from '../db';
import { body, can, capabilitiesIn, found, fullName, inProject } from '../rules';

export function workload(db: Db, projectId: string, personId: string, role: Member['role']) {
  if (role === 'developer') {
    const mine = db.defects.filter(
      (defect) => defect.projectId === projectId && defect.assigneeId === personId,
    );
    return {
      assigned: mine.length,
      done: mine.filter((defect) =>
        ['fixed', 'retest', 'closed', 'invalid'].includes(defect.status),
      ).length,
      unit: 'defects' as const,
    };
  }
  const active = new Set(
    db.runs
      .filter((run) => run.projectId === projectId && run.status === 'active')
      .map((run) => run.number),
  );
  const tests = db.entries.filter(
    (entry) =>
      entry.projectId === projectId && active.has(entry.run) && entry.assigneeId === personId,
  );
  const reviews = [...db.requirements, ...db.scenarios, ...db.testCases].filter(
    (entry) => entry.projectId === projectId && entry.assigneeId === personId,
  );
  return {
    assigned: tests.length + reviews.length,
    done:
      tests.filter((entry) => entry.result !== 'not-run').length +
      reviews.filter((entry) => entry.status !== 'pending-review').length,
    unit: 'items' as const,
  };
}

export const memberHandlers = [
  api.get('/projects/:projectId/invite-candidates', (context) => {
    const { me, projectId } = inProject(context, 'manage');
    const { db } = context;
    const currentMemberIds = new Set(
      db.memberships.filter((entry) => entry.projectId === projectId).map((entry) => entry.personId),
    );
    const pendingEmails = new Set(
      db.invitations
        .filter((entry) => entry.projectId === projectId)
        .filter((entry) => (entry.status ?? 'pending') === 'pending')
        .map((entry) => entry.email.toLowerCase()),
    );
    return {
      items: db.people
        .filter(
          (person) =>
            person.id !== me.id &&
            !currentMemberIds.has(person.id) &&
            !pendingEmails.has(person.email.toLowerCase()),
        )
        .map((person) => ({ id: person.id, name: fullName(person), email: person.email }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }),

  api.get('/projects/:projectId/members', (context) => {
    const { member, projectId } = inProject(context, 'workspace');
    const { db } = context;
    const full = can(member, 'manage');
    const people: Member[] = db.memberships
      .filter((entry) => entry.projectId === projectId)
      .map((entry) => {
        const record = found(
          db.people.find((person) => person.id === entry.personId),
          'That person',
        );
        return {
          id: record.id,
          name: fullName(record),
          role: entry.role,
          capabilities: capabilitiesIn(db, projectId, entry.role),
          ...(full && {
            email: record.email,
            status: db.invitations.some(
              (invitation) =>
                invitation.projectId === projectId &&
                invitation.email.toLowerCase() === record.email.toLowerCase() &&
                invitation.status === 'accepted',
            )
              ? ('accepted' as const)
              : ('active' as const),
            workload: workload(db, projectId, record.id, entry.role),
          }),
        };
      });
    const invited: Member[] = full
      ? db.invitations
          .filter((entry) => entry.projectId === projectId && (entry.status ?? 'pending') === 'pending')
          .map((entry) => ({
            id: entry.id,
            name: entry.email,
            role: entry.role,
            capabilities: [],
            email: entry.email,
            status: 'invited' as const,
          }))
      : [];
    return { items: [...people, ...invited] };
  }),

  api.post('/projects/:projectId/invitations', async (context) => {
    const { me, projectId } = inProject(context, 'manage');
    const input = await body(context.request, InviteInput);
    const { db } = context;
    const memberEmails = db.memberships
      .filter((entry) => entry.projectId === projectId)
      .flatMap((entry) => db.people.filter((person) => person.id === entry.personId))
      .map((person) => person.email.toLowerCase());
    const already = input.emails.find((email) => memberEmails.includes(email.toLowerCase()));
    if (already) {
      throw fail(422, 'validation', 'Check the highlighted fields, then try again.', {
        emails: `${already} is already in this project.`,
      });
    }
    for (const email of input.emails) {
      if (
        db.invitations.some(
          (entry) =>
            entry.projectId === projectId &&
            entry.email.toLowerCase() === email.toLowerCase() &&
            (entry.status ?? 'pending') === 'pending',
        )
      ) {
        continue;
      }
      db.invitations.push({
        id: `inv-${crypto.randomUUID()}`,
        projectId,
        email,
        role: input.role,
        invitedBy: me.id,
        at: new Date().toISOString(),
      });
    }
  }),

  api.patch('/projects/:projectId/members/:memberId', async (context) => {
    const { me, projectId } = inProject(context, 'manage');
    const input = await body(context.request, RoleInput);
    const { db, params } = context;
    const target = found(
      db.memberships.find(
        (entry) => entry.projectId === projectId && entry.personId === params.memberId,
      ),
      'That member',
    );
    if (target.role === 'project-manager') {
      throw fail(
        422,
        'validation',
        'The project manager’s role changes only through Change project manager in Project settings.',
      );
    }
    if (target.personId === me.id) {
      throw fail(422, 'validation', 'You can’t change your own role. Ask the project manager.');
    }
    target.role = input.role;
  }),
];
