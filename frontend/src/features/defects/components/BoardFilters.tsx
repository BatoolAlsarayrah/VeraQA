import { useId } from 'react';

import { Select } from '@/components/ui';
import type { Person } from '@/types';

import { SEVERITIES } from '../words';

type Props = {
  severity: string;
  developer: string | null;
  people: Person[];
  meId: string;
  onPick: (name: 'severity' | 'developer', value: string) => void;
};

const severityLabel = (severity: string) => severity[0]?.toUpperCase() + severity.slice(1);

export function BoardFilters({ severity, developer, people, meId, onPick }: Props) {
  const id = useId();
  const field =
    'flex min-w-0 flex-1 flex-col gap-1.5 tablet:flex-none tablet:flex-row tablet:items-center tablet:gap-2';
  const select = 'min-w-0 flex-1 tablet:w-36';

  return (
    <div
      role="group"
      aria-label="Filter defects"
      className="flex w-full gap-x-4 gap-y-3 tablet:w-auto"
    >
      <div className={field}>
        <label htmlFor={`${id}-severity`} className="shrink-0 text-body-sm text-text-2">
          Severity
        </label>
        <Select
          id={`${id}-severity`}
          value={severity}
          onChange={(event) => onPick('severity', event.target.value)}
          className={select}
        >
          <option value="">All</option>
          {SEVERITIES.map((level) => (
            <option key={level} value={level}>
              {severityLabel(level)}
            </option>
          ))}
        </Select>
      </div>
      {developer !== null && (
        <div className={field}>
          <label htmlFor={`${id}-developer`} className="shrink-0 text-body-sm text-text-2">
            Developer
          </label>
          <Select
            id={`${id}-developer`}
            value={developer}
            onChange={(event) => onPick('developer', event.target.value)}
            className={select}
          >
            <option value="">Everyone</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.id === meId ? `${person.name} (you)` : person.name}
              </option>
            ))}
          </Select>
        </div>
      )}
    </div>
  );
}
