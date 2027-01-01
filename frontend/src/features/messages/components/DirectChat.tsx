import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent,useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Button, Panel, Textarea } from '@/components/ui';
import { useSession } from '@/hooks';
import { errorMessage, keys, paths, when } from '@/lib';

import {
  directContactsQuery,
  directConversationQuery,
  type PresenceStatus,
  sendDirectMessage,
} from '../api';
import { PresenceAvatar } from './PresenceAvatar';

const presenceDot: Record<PresenceStatus, string> = {
  available: 'bg-ok',
  busy: 'bg-bad',
  away: 'bg-warn',
  'do-not-disturb': 'bg-bad',
  offline: 'bg-text-3',
};

type Props = {
  projectId: string;
  userId: string;
  name: string;
  presence: PresenceStatus;
};

export function DirectChat({ projectId, userId, name, presence }: Props) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const query = useQuery(directConversationQuery(projectId, userId));
  const [body, setBody] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const mutation = useMutation({
    mutationFn: (value: string) => sendDirectMessage(projectId, userId, value),
    onSuccess: (message) => {
      queryClient.setQueryData(directConversationQuery(projectId, userId).queryKey, (current: { items: typeof message[] } | undefined) => ({
        items: [...(current?.items ?? []), message],
      }));
      void queryClient.invalidateQueries({ queryKey: directContactsQuery(projectId).queryKey });
      setBody('');
    },
  });

  useEffect(() => {
    if (end.current?.scrollIntoView) end.current.scrollIntoView({ block: 'end' });
  }, [query.data?.items.length]);
  useEffect(() => {
    if (!query.isPending && !query.isError) {
      void queryClient.invalidateQueries({ queryKey: directContactsQuery(projectId).queryKey });
      void queryClient.invalidateQueries({ queryKey: keys.notifications(projectId) });
    }
  }, [projectId, query.dataUpdatedAt, query.isError, query.isPending, queryClient]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if (text && !mutation.isPending) mutation.mutate(text);
  }

  return (
    <Panel className="flex h-[calc(100dvh-13rem)] min-h-100 flex-col overflow-hidden p-0">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3 tablet:px-5">
        <Link
          to={paths.directMessages(projectId)}
          aria-label="Back to direct messages"
          className="grid size-9 place-items-center rounded-full text-text-2 hover:bg-subtle tablet:hidden"
        >
          ‹
        </Link>
        <PresenceAvatar projectId={projectId} userId={userId} name={name} size={36} />
        <div className="min-w-0">
          <h2 className="truncate text-title text-text">{name}</h2>
          <p className="flex items-center gap-1.5 text-caption text-text-2">
            <span className={`size-2 rounded-full ${presenceDot[presence]}`} />
            {presence.replaceAll('-', ' ')}
          </p>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto bg-subtle/25 px-4 py-4 tablet:px-5" aria-live="polite">
        {query.isPending && <p className="text-body-sm text-text-2">Loading messages…</p>}
        {query.isError && <p role="alert" className="text-body-sm text-bad">Unable to load this conversation. {errorMessage(query.error)}</p>}
        {!query.isPending && !query.isError && query.data.items.length === 0 && (
          <div className="m-auto max-w-sm py-8 text-center">
            <p className="font-semibold text-text">Say hello to {name}</p>
            <p className="mt-1 text-body-sm text-text-2">This conversation is private to the two of you.</p>
          </div>
        )}
        {query.data?.items.map((message) => {
          const mine = message.actor.type === 'person' && message.actor.id === user.id;
          return (
            <article key={message.id} className={`flex w-full items-end gap-2.5 ${mine ? 'justify-end' : 'justify-start'}`}>
              {!mine && <PresenceAvatar projectId={projectId} userId={userId} name={name} size={36} />}
              <div className={`flex max-w-[min(78%,42rem)] min-w-0 flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div className={`mb-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-1 text-micro text-text-2 ${mine ? 'justify-end text-right' : ''}`}>
                  <span className="font-semibold text-text">{mine ? user.name : name}</span>
                  {mine && <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[0.625rem] font-medium text-primary">You</span>}
                  <time dateTime={message.at}>{when(message.at)}</time>
                </div>
                <p className={`w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-body-sm leading-relaxed shadow-sm ${mine ? 'rounded-br-md border border-primary/15 bg-primary-soft text-text' : 'rounded-bl-md border border-border bg-surface text-text'}`}>
                  {message.body}
                </p>
              </div>
              {mine && <PresenceAvatar projectId={projectId} userId={user.id} name={user.name} size={36} />}
            </article>
          );
        })}
        <div ref={end} aria-hidden="true" />
      </div>
      <form onSubmit={submit} className="border-t border-border bg-surface p-3 tablet:p-4">
        {mutation.isError && <p role="alert" className="mb-2 text-body-sm text-bad">Message wasn't sent. {errorMessage(mutation.error)}</p>}
        <div className="flex items-end gap-2">
          <Textarea
            aria-label={`Message ${name}`}
            placeholder={`Message ${name}…`}
            rows={2}
            maxLength={2000}
            value={body}
            onChange={(event) => {
              mutation.reset();
              setBody(event.currentTarget.value);
            }}
            className="min-h-12 flex-1"
          />
          <Button type="submit" icon="arrow-right" aria-label="Send direct message" loading={mutation.isPending} disabled={!body.trim()} />
        </div>
      </form>
    </Panel>
  );
}
