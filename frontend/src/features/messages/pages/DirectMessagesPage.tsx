import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { Avatar } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { Button, Panel, Skeleton } from '@/components/ui';
import { useMediaQuery, useProject } from '@/hooks';
import { errorMessage, paths, when } from '@/lib';

import { directContactsQuery } from '../api';
import { DirectChat } from '../components/DirectChat';
import { PresenceAvatar } from '../components/PresenceAvatar';

export function DirectMessagesPage() {
  const project = useProject();
  const { userId = '' } = useParams();
  const navigate = useNavigate();
  const mobile = useMediaQuery('(max-width: 48rem)');
  const [search, setSearch] = useState('');
  const projectId = project?.projectId ?? '';
  const query = useQuery(directContactsQuery(projectId));
  const contacts = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return (query.data?.items ?? []).filter((contact) =>
      !needle || contact.name.toLocaleLowerCase().includes(needle),
    );
  }, [query.data?.items, search]);
  const selected = query.data?.items.find((contact) => contact.id === userId);

  if (!project) return <Panel>No project is selected.</Panel>;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <PageHeader
        title="Direct messages"
        lede="Private conversations with members of this project."
        back={{ to: paths.messages(projectId), label: 'Project chat' }}
      />
      <div className="grid min-h-112 gap-4 desktop:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
        {(!mobile || !userId) && (
          <Panel className="min-h-112 gap-0 overflow-hidden p-0">
            <div className="border-b border-border px-4 py-4">
              <h2 className="text-title text-text">People</h2>
              <label className="sr-only" htmlFor="direct-message-search">Search people</label>
              <input
                id="direct-message-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Search people…"
                className="mt-3 min-h-10 w-full rounded-control border border-border bg-field px-3 text-body-sm text-text placeholder:text-text-3"
              />
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              {query.isPending && <div className="p-4"><Skeleton lines={5} /></div>}
              {query.isError && <p role="alert" className="p-4 text-body-sm text-bad">{errorMessage(query.error)}</p>}
              {contacts.map((contact) => (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => void navigate(paths.directMessage(projectId, contact.id))}
                  aria-current={contact.id === userId ? 'true' : undefined}
                  className={`flex min-w-0 cursor-pointer items-center gap-3 border-b border-border px-4 py-3 text-left transition-colors ${contact.id === userId ? 'bg-primary-soft' : 'bg-surface hover:bg-subtle'}`}
                >
                  <PresenceAvatar projectId={projectId} userId={contact.id} name={contact.name} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-label font-semibold text-text">{contact.name}</span>
                      {contact.at && <time className="shrink-0 text-micro text-text-3">{when(contact.at)}</time>}
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-caption text-text-2">{contact.lastMessage ?? 'Start a conversation'}</span>
                      {contact.unreadCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-primary-fill px-1.5 py-0.5 text-[0.625rem] font-semibold text-on-p">{contact.unreadCount}</span>}
                    </span>
                  </span>
                </button>
              ))}
              {!query.isPending && !query.isError && contacts.length === 0 && (
                <p className="p-5 text-center text-body-sm text-text-2">No project members match that name.</p>
              )}
            </div>
          </Panel>
        )}
        {(!mobile || Boolean(userId)) && (
          <div className="min-w-0">
            {selected ? (
              <DirectChat
                projectId={projectId}
                userId={selected.id}
                name={selected.name}
                presence={selected.presence}
              />
            ) : query.isPending ? (
              <Panel className="min-h-112 justify-center">
                <Skeleton lines={6} />
              </Panel>
            ) : query.isError ? (
              <Panel className="min-h-112 justify-center text-center">
                <p role="alert" className="text-body-sm text-bad">{errorMessage(query.error)}</p>
              </Panel>
            ) : userId ? (
              <Panel className="min-h-112 justify-center text-center">
                <Avatar name="?" size={40} />
                <p className="text-body-sm text-text-2">This person isn’t a member of the selected project.</p>
                <Button onClick={() => void navigate(paths.directMessages(projectId))}>Back to messages</Button>
              </Panel>
            ) : (
              <Panel className="hidden h-full min-h-112 items-center justify-center text-center desktop:flex">
                <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary" aria-hidden="true">✉</span>
                <div>
                  <h2 className="text-title text-text">Choose someone to message</h2>
                  <p className="mt-1 text-body-sm text-text-2">Your one-to-one conversations will appear here.</p>
                </div>
              </Panel>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
