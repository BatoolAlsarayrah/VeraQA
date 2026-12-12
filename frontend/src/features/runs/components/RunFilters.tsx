import { useId } from 'react';

import { Segmented, Select } from '@/components/ui';
import type { Person, RunEntry } from '@/types';

import { type Show, shows } from '../filters';

type Props = {
  entries: RunEntry[];
  show: Show;
  who: string;
  meId: string;
  onShow: (show: Show) => void;
  onWho: (who: string) => void;
};

export function RunFilters({ entries, show, who, meId, onShow, onWho }: Props) {
  const id = useId();
  const people = new Map<string, Person>();
  for (const entry of entries) if (entry.assignee) people.set(entry.assignee.id, entry.assignee);
  const unassigned = entries.some((entry) => !entry.assignee);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <Segmented
        name="show"
        label="Filter by result"
        options={shows(entries.map((entry) => entry.result))}
        value={show}
        onChange={onShow}
      />
      <div className="flex min-w-0 items-center gap-2 max-tablet:w-full">
        <label htmlFor={`${id}-who`} className="shrink-0 text-label text-text-2">
          Assigned to
        </label>
        <Select
          id={`${id}-who`}
          value={who || 'everyone'}
          onChange={(event) => onWho(event.target.value)}
          className="min-w-0 flex-1 tablet:w-56"
        >
          <option value="everyone">Everyone</option>
          {[...people.values()].map((person) => (
            <option key={person.id} value={person.id}>
              {person.id === meId ? `${person.name} (you)` : person.name}
            </option>
          ))}
          {unassigned && <option value="none">Unassigned</option>}
        </Select>
      </div>
    </div>
  );
}
