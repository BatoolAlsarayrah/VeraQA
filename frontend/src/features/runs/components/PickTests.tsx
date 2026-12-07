import { useId, useState } from 'react';

import { Button, EmptyState, Input, Segmented, Select } from '@/components/ui';
import type { Person, TestCaseSummary } from '@/types';

import { type Show, shows } from '../filters';
import { groups } from '../pick';
import { PickGroup } from './PickGroup';

type Props = {
  cases: TestCaseSummary[];
  people: Person[];
  selected: Set<string>;
  assignees: Record<string, string | null>;
  errors: Record<string, string>;
  onToggle: (ids: string[], on: boolean) => void;
  onAssign: (id: string, person: string | null) => void;
  onAssignSelected: (person: string | null) => void;
};

export function PickTests({ cases, people, selected, onAssignSelected, ...rest }: Props) {
  const id = useId();
  const [show, setShow] = useState<Show>('');
  const [search, setSearch] = useState('');
  const shown = groups(cases, show, search);

  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="sr-only">Test cases</legend>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <Segmented
          name="last-result"
          label="Filter by last result"
          options={shows(cases.map((item) => item.lastResult))}
          value={show}
          onChange={setShow}
        />
        <p aria-live="polite" className="text-body-sm text-text-2 tabular-nums">
          {`${String(selected.size)} of ${String(cases.length)} selected`}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Input
          type="search"
          aria-label="Search test cases"
          placeholder="Search IDs, titles or scenarios"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-w-0 flex-1 basis-56 tablet:max-w-80"
        />
        <div className="flex min-w-0 items-center gap-2 max-tablet:w-full">
          <label htmlFor={`${id}-bulk`} className="shrink-0 text-label text-text-2">
            Assign selected to
          </label>
          <Select
            id={`${id}-bulk`}
            value=""
            disabled={selected.size === 0}
            onChange={(event) => {
              const value = event.target.value;
              onAssignSelected(value === 'none' ? null : value);
            }}
            className="min-w-0 flex-1 tablet:w-52"
          >
            <option value="" disabled>
              Choose a person
            </option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
            <option value="none">Unassigned</option>
          </Select>
        </div>
      </div>
      <div className="@container overflow-clip rounded-panel border border-border bg-surface transition-theme">
        <div
          aria-hidden="true"
          className="hidden grid-cols-[1.125rem_minmax(0,1fr)_12rem_6.5rem] gap-x-4 px-6 py-2.5 text-caption font-semibold text-text @min-[44rem]:grid"
        >
          <span className="col-start-2">Test case</span>
          <span>Assigned to</span>
          <span>Last result</span>
        </div>
        {shown.length > 0 ? (
          shown.map((group) => (
            <PickGroup
              key={group.scenario.id}
              group={group}
              people={people}
              selected={selected}
              {...rest}
            />
          ))
        ) : (
          <EmptyState
            title="No test cases match"
            action={
              <Button
                onClick={() => {
                  setShow('');
                  setSearch('');
                }}
              >
                Clear filters
              </Button>
            }
          >
            Try another search or last result.
          </EmptyState>
        )}
      </div>
    </fieldset>
  );
}
