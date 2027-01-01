import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent,useEffect, useRef, useState } from 'react';

import { Avatar } from '@/components/domain';
import { Button, Panel, Textarea } from '@/components/ui';
import { useSession } from '@/hooks';
import { errorMessage, when } from '@/lib';

import { type MessageContext,messageKey, messagesQuery, sendMessage } from '../api';

const presenceDot = {
  available: 'bg-ok',
  busy: 'bg-bad',
  away: 'bg-warn',
  'do-not-disturb': 'bg-bad',
  offline: 'bg-text-3',
} as const;

type Props = {
  projectId: string;
  context?: MessageContext;
  itemId?: string;
  title?: string;
  description?: string;
  fullHeight?: boolean;
};

export function MessageThread({
  projectId,
  context = 'project',
  itemId,
  title = context === 'project' ? 'Project chat' : 'Discussion',
  description = context === 'project'
    ? 'Share updates and coordinate with everyone on this project.'
    : 'Keep questions and decisions with the item they refer to.',
  fullHeight = false,
}: Props) {
  const { user } = useSession();
  const client = useQueryClient();
  const query = useQuery(messagesQuery(projectId, context, itemId));
  const [body, setBody] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const mutation = useMutation({
    mutationFn: (value: string) => sendMessage(projectId, context, itemId, value),
    onSuccess: (message) => {
      client.setQueryData(messageKey(projectId, context, itemId), (current: { items: typeof message[] } | undefined) => ({
        items: [...(current?.items ?? []), message],
      }));
      setBody('');
    },
    onError: () => undefined,
  });

  useEffect(() => {
    if (end.current?.scrollIntoView) end.current.scrollIntoView({ block: 'end' });
  }, [query.data?.items.length]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if (text && !mutation.isPending) mutation.mutate(text);
  }

  return (
    <Panel className={`flex min-h-80 flex-col overflow-hidden ${fullHeight ? 'h-[calc(100dvh-12rem)] min-h-112' : 'max-h-128'}`}>
      <div className="border-b border-border px-4 py-4 tablet:px-5">
        <h2 className="text-title text-text">{title}</h2>
        <p className="mt-1 text-body-sm text-text-2">{description}</p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto bg-subtle/25 px-4 py-4 tablet:px-5" aria-live="polite">
        {query.isPending && <p className="text-body-sm text-text-2">Loading messages…</p>}
        {query.isError && <p role="alert" className="text-body-sm text-bad">Messages couldn't load. {errorMessage(query.error)}</p>}
        {!query.isPending && !query.isError && query.data.items.length === 0 && (
          <div className="m-auto max-w-sm py-8 text-center">
            <div className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-primary-soft text-primary">
              <span aria-hidden="true" className="text-xl">✦</span>
            </div>
            <p className="font-semibold text-text">Start the conversation</p>
            <p className="mt-1 text-body-sm text-text-2">Messages stay with this project and are visible to its members.</p>
          </div>
        )}
        {query.data?.items.map((message) => {
          const mine = message.actor.type === 'person' && message.actor.id === user.id;
          return (
            <article
              key={message.id}
              className={`flex w-full items-end gap-2.5 ${mine ? 'justify-end' : 'justify-start'}`}
            >
              {!mine && (
                <span className="relative inline-flex h-fit shrink-0">
                  <Avatar name={message.actor.type === 'person' ? message.actor.name : 'AI'} userId={message.actor.type === 'person' ? message.actor.id : undefined} size={36} />
                  {message.actor.type === 'person' && (
                    <span
                      title={message.actor.presence.replaceAll('-', ' ')}
                      aria-label={message.actor.presence.replaceAll('-', ' ')}
                      className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-surface ${presenceDot[message.actor.presence]}`}
                    />
                  )}
                </span>
              )}
              <div className={`flex max-w-[min(78%,42rem)] min-w-0 flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div className={`mb-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-1 text-micro text-text-2 ${mine ? 'justify-end text-right' : ''}`}>
                  <span className="font-semibold text-text">{message.actor.type === 'person' ? message.actor.name : 'AI'}</span>
                  {mine && <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[0.625rem] font-medium text-primary">You</span>}
                  <time dateTime={message.at}>{when(message.at)}</time>
                </div>
                <p
                  className={`w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-body-sm leading-relaxed shadow-sm ${mine ? 'rounded-br-md border border-primary/15 bg-primary-soft text-text' : 'rounded-bl-md border border-border bg-surface text-text'}`}
                >
                  {message.body}
                </p>
              </div>
              {mine && (
                <span className="relative inline-flex h-fit shrink-0">
                  <Avatar name={message.actor.type === 'person' ? message.actor.name : 'AI'} userId={message.actor.type === 'person' ? message.actor.id : undefined} size={36} />
                  {message.actor.type === 'person' && (
                    <span
                      title={message.actor.presence.replaceAll('-', ' ')}
                      aria-label={message.actor.presence.replaceAll('-', ' ')}
                      className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-surface ${presenceDot[message.actor.presence]}`}
                    />
                  )}
                </span>
              )}
            </article>
          );
        })}
        <div ref={end} aria-hidden="true" />
      </div>
      <form onSubmit={submit} className="border-t border-border bg-surface p-3 tablet:p-4">
        {mutation.isError && <p role="alert" className="mb-2 text-body-sm text-bad">Message wasn't sent. {errorMessage(mutation.error)}</p>}
        <div className="flex items-end gap-2">
          <Textarea
            aria-label="Write a message"
            placeholder="Write a message…"
            rows={2}
            maxLength={2000}
            value={body}
            onChange={(event) => {
              mutation.reset();
              setBody(event.currentTarget.value);
            }}
            className="min-h-12 flex-1"
          />
          <Button type="submit" icon="arrow-right" aria-label="Send message" loading={mutation.isPending} disabled={!body.trim()} />
        </div>
        <p className="mt-1.5 text-micro text-text-2">Visible to project members · Up to 2,000 characters</p>
      </form>
    </Panel>
  );
}
