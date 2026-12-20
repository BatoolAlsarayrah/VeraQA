import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, EmptyState, Panel, Skeleton } from '@/components/ui';
import { counted, dayHeading } from '@/lib';
import type { ActivityEntry } from '@/types';

import { activityQuery, type Filters } from '../api';
import { ActivityDay } from './ActivityDay';

type Props = { projectId: string; filters: Filters; onClear: () => void };

function byDay(entries: ActivityEntry[], now: number) {
  const days = new Map<string, ActivityEntry[]>();
  for (const entry of entries) {
    const title = dayHeading(entry.at, now);
    days.set(title, [...(days.get(title) ?? []), entry]);
  }
  return [...days];
}

export function ActivityFeed({ projectId, filters, onClear }: Props) {
  const [now] = useState(() => Date.now());
  const [focusId, setFocusId] = useState<string | null>(null);
  const feed = useInfiniteQuery(activityQuery(projectId, filters));
  const filtered = Boolean(filters.person || filters.type);
  const entries = feed.data?.pages.flatMap((page) => page.items) ?? [];
  const count = entries.length;
  const matched =
    count === 0
      ? 'No changes match'
      : feed.hasNextPage
        ? `More than ${counted(count, 'change')} match`
        : count === 1
          ? '1 change matches'
          : `${String(count)} changes match`;

  // The older entries take focus, since the button that loaded them is gone after the last page.
  async function older() {
    const result = await feed.fetchNextPage();
    const first = result.data?.pages.flatMap((page) => page.items)[count];
    if (first) setFocusId(first.id);
  }

  return (
    <>
      <p role="status" className="sr-only">
        {filtered && feed.isSuccess ? matched : ''}
      </p>
      {feed.isPending ? (
        <Panel>
          <Skeleton lines={6} />
        </Panel>
      ) : feed.isError ? (
        <Panel>
          <p className="text-text-2">
            The activity log couldn’t load. Check your connection, then try again.
          </p>
          <Button className="self-start" onClick={() => void feed.refetch()}>
            Try again
          </Button>
        </Panel>
      ) : entries.length === 0 ? (
        <Panel>
          {filtered ? (
            <EmptyState
              title="No changes match"
              action={<Button onClick={onClear}>Clear filters</Button>}
            >
              Try another person or type.
            </EmptyState>
          ) : (
            <EmptyState title="Nothing has happened yet">
              Changes show up here once people start uploading, reviewing and testing.
            </EmptyState>
          )}
        </Panel>
      ) : (
        <div className="flex flex-col gap-6">
          {byDay(entries, now).map(([title, day]) => (
            <ActivityDay
              key={title}
              projectId={projectId}
              title={title}
              entries={day}
              focusId={focusId}
            />
          ))}
          {feed.hasNextPage && (
            <Button
              className="self-center"
              loading={feed.isFetchingNextPage}
              onClick={() => void older()}
            >
              Show older activity
            </Button>
          )}
          {feed.isFetchNextPageError && (
            <p role="alert" className="text-center text-body-sm text-bad">
              Older activity couldn’t load. Try again.
            </p>
          )}
        </div>
      )}
    </>
  );
}
