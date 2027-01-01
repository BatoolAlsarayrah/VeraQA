import { useQuery } from '@tanstack/react-query';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';

import { Icon } from '@/components/domain';
import { Skeleton } from '@/components/ui';
import { useSession } from '@/hooks';
import { errorMessage, paths, when } from '@/lib';

import { directContactsQuery } from '../api';
import { PresenceAvatar } from './PresenceAvatar';

type Notice = { unread: boolean; targetType?: string | undefined };

export function MessagePicker({ projectId, notices = [] }: { projectId: string; notices?: Notice[] }) {
  const { user } = useSession();
  const searchId = useId();
  const [search, setSearch] = useState('');
  const query = useQuery(directContactsQuery(projectId));
  const needle = search.trim().toLocaleLowerCase();
  const contacts = useMemo(
    () => (query.data?.items ?? []).filter((item) => !needle || item.name.toLocaleLowerCase().includes(needle)),
    [needle, query.data?.items],
  );
  const unreadDirect = query.data?.items.reduce((sum, item) => sum + item.unreadCount, 0) ?? 0;
  const unreadGroup = notices.filter((notice) => notice.unread && notice.targetType === 'messages').length;

  return (
    <div className="flex max-h-[min(78dvh,38rem)] w-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-title text-text">Messages</h2>
          <p className="text-caption text-text-2">Project conversations</p>
        </div>
        <span className="flex shrink-0 items-center gap-1">
          <Link to={paths.members(projectId)} className="rounded-control px-2 py-2 text-label font-semibold text-primary hover:bg-primary-soft">
            Team
          </Link>
          <Link to={paths.directMessages(projectId)} className="rounded-control px-2 py-2 text-label font-semibold text-primary hover:bg-primary-soft">
            See all
          </Link>
        </span>
      </div>
      <div className="border-b border-border p-2">
        <Link to={paths.messages(projectId)} className="flex items-center gap-3 rounded-control px-3 py-2.5 text-text no-underline hover:bg-subtle">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><Icon name="chat" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-label font-semibold">Project chat</span>
            <span className="block truncate text-caption text-text-2">Group conversation for everyone</span>
          </span>
          {unreadGroup > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-primary-fill px-1.5 py-0.5 text-micro font-semibold text-on-p">{unreadGroup}</span>}
        </Link>
      </div>
      <div className="p-3 pb-2">
        <label className="sr-only" htmlFor={searchId}>Find a person</label>
        <input
          id={searchId}
          type="search"
          placeholder="Find a person…"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          className="min-h-9 w-full rounded-control border border-border bg-field px-3 text-body-sm text-text placeholder:text-text-3"
        />
      </div>
      <div className="border-t border-border px-4 py-2">
        <p className="text-caption font-semibold text-text-2">
          Project members
          {!query.isPending && !query.isError && ` · ${(query.data?.items.length ?? 0) + 1}`}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {query.isPending && <div className="p-3"><Skeleton lines={4} /></div>}
        {query.isError && <p role="alert" className="p-3 text-body-sm text-bad">{errorMessage(query.error)}</p>}
        {!query.isPending && !query.isError && (
          <div className="flex items-center gap-3 rounded-control px-3 py-2.5 text-text">
            <PresenceAvatar projectId={projectId} userId={user.id} name={user.name} size={36} />
            <span className="min-w-0 flex-1 truncate text-label font-semibold">
              {user.name} <span className="font-normal text-text-2">(you)</span>
            </span>
          </div>
        )}
        {!query.isPending && !query.isError && contacts.map((contact) => (
          <Link
            key={contact.id}
            to={paths.directMessage(projectId, contact.id)}
            className="flex items-center gap-3 rounded-control px-3 py-2.5 text-text no-underline hover:bg-subtle"
          >
            <PresenceAvatar projectId={projectId} userId={contact.id} name={contact.name} size={36} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-label font-semibold">{contact.id === user.id ? `${contact.name} (you)` : contact.name}</span>
                {contact.at && <time className="shrink-0 text-micro text-text-3">{when(contact.at)}</time>}
              </span>
              <span className="block truncate text-caption text-text-2">{contact.lastMessage ?? 'Start a conversation'}</span>
            </span>
            {contact.unreadCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-primary-fill px-1.5 py-0.5 text-micro font-semibold text-on-p">{contact.unreadCount}</span>}
          </Link>
        ))}
        {!query.isPending && !query.isError && contacts.length === 0 && (
          <p className="px-3 py-5 text-center text-body-sm text-text-2">No people match that name.</p>
        )}
      </div>
      {unreadDirect > 0 && <p className="border-t border-border px-4 py-2 text-caption text-text-2">{unreadDirect} unread direct {unreadDirect === 1 ? 'message' : 'messages'}</p>}
    </div>
  );
}
