import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, EmptyState, Panel, Skeleton } from '@/components/ui';
import { dayHeading } from '@/lib';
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
  const feed = useInfiniteQuery(activityQuery(projectId, filters));
  const filtered = Boolean(filters.person || filters.type);

  if (feed.isPending) {
    return (
      <Panel>
        <Skeleton lines={6} />
      </Panel>
    );
  }
  if (feed.isError) {
    return (
      <Panel>
        <p className="text-text-2">
          The activity log couldn’t load. Check your connection, then try again.
        </p>
        <Button className="self-start" onClick={() => void feed.refetch()}>
          Try again
        </Button>
      </Panel>
    );
  }

  const entries = feed.data.pages.flatMap((page) => page.items);
  if (entries.length === 0) {
    return (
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
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {byDay(entries, now).map(([title, day]) => (
        <ActivityDay key={title} projectId={projectId} title={title} entries={day} />
      ))}
      {feed.hasNextPage && (
        <Button
          className="self-center"
          loading={feed.isFetchingNextPage}
          onClick={() => void feed.fetchNextPage()}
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
  );
}
