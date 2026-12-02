import { when } from '@/lib';
import type { Requirement } from '@/types';

function at(iso: string, now: number) {
  const text = when(iso, now);
  if (/^(Just now|Today|Yesterday)|ago$/.test(text)) {
    return text.charAt(0).toLowerCase() + text.slice(1);
  }
  return `on ${text}`;
}

export function story(requirement: Requirement, now = Date.now()) {
  const { addedBy, addedAt, source, history, status, decidedBy, decidedAt } = requirement;
  const added = source.file ? 'Uploaded' : 'Typed in';
  const parts = [
    addedBy ? `${added} by ${addedBy.name} ${at(addedAt, now)}.` : `${added} ${at(addedAt, now)}.`,
  ];

  const edit = history.findLast(
    (entry) => entry.action === 'edited' || entry.action === 'rewrite-accepted',
  );
  if (!edit) parts.push('Not edited.');
  else if (edit.actor.type === 'person') {
    const accepted = edit.action === 'rewrite-accepted' ? ' (rewrite accepted)' : '';
    parts.push(`Edited by ${edit.actor.name}${accepted}.`);
  }

  if (status === 'pending-review') parts.push('Not approved yet.');
  else if (decidedBy && decidedAt) {
    const verb = status === 'approved' ? 'Approved' : 'Rejected';
    parts.push(`${verb} by ${decidedBy.name} ${at(decidedAt, now)}.`);
  }

  return parts.join(' ');
}
