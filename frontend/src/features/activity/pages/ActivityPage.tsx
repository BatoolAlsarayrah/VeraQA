import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { ListFilters } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { membersQuery } from '@/features/members';

import type { Filters } from '../api';
import { ActivityExport } from '../components/ActivityExport';
import { ActivityFeed } from '../components/ActivityFeed';

const TYPES = [
  { value: 'srs', label: 'SRS uploads' },
  { value: 'requirements', label: 'Requirements' },
  { value: 'scenarios', label: 'Scenarios' },
  { value: 'test-cases', label: 'Test cases' },
  { value: 'runs', label: 'Test runs' },
  { value: 'defects', label: 'Defects' },
  { value: 'invalid', label: 'Invalid defects' },
  { value: 'blocked', label: 'Blocked tests' },
];

export function ActivityPage() {
  const { projectId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const members = useQuery(membersQuery(projectId));
  const [cleared, setCleared] = useState(0);
  const filters: Filters = { person: params.get('person') ?? '', type: params.get('type') ?? '' };
  const people = (members.data ?? [])
    .filter((member) => member.status !== 'invited')
    .map((member) => ({ value: member.id, label: member.name }));
  const personName = filters.person === 'ai'
    ? 'AI analysis'
    : people.find((person) => person.value === filters.person)?.label ?? 'Person';

  function pick(name: string, value: string) {
    const next = { ...filters, [name]: value };
    setParams(Object.fromEntries(Object.entries(next).filter(([, kept]) => kept)), {
      replace: true,
    });
  }

  return (
    <>
      <PageHeader
        title="Activity log"
        lede="Every important change in this project, who made it, and when."
        focusKey={cleared ? String(cleared) : undefined}
        actions={<ActivityExport projectId={projectId} filters={filters} personName={personName} />}
      />
      <ListFilters
        noun="change"
        onPick={pick}
        filters={[
          {
            name: 'person',
            label: 'Person',
            any: 'Everyone',
            value: filters.person,
            options: [{ value: 'ai', label: 'AI analysis' }, ...people],
          },
          {
            name: 'type',
            label: 'Type',
            any: 'All changes',
            value: filters.type,
            options: TYPES,
          },
        ]}
      />
      <ActivityFeed
        projectId={projectId}
        filters={filters}
        onClear={() => {
          setParams({}, { replace: true });
          setCleared((times) => times + 1);
        }}
      />
    </>
  );
}
