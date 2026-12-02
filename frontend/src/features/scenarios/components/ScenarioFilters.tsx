import { useId, useState } from 'react';

import { Button, Input, Select, Sheet } from '@/components/ui';
import { useMediaQuery } from '@/hooks';
import { counted } from '@/lib';
import type { RequirementRef } from '@/types';

export type Filters = { q: string; status: string; requirement: string };

type Props = {
  filters: Filters;
  requirements: RequirementRef[];
  shown: number;
  onChange: (next: Partial<Filters>) => void;
};

function Picks({ filters, requirements, onChange }: Omit<Props, 'shown'>) {
  const id = useId();

  return (
    <>
      <div className="flex flex-col gap-1.5 tablet:flex-row tablet:items-center tablet:gap-2">
        <label htmlFor={`${id}-status`} className="text-label text-text-2">
          Status
        </label>
        <Select
          id={`${id}-status`}
          value={filters.status}
          onChange={(event) => onChange({ status: event.target.value })}
        >
          <option value="">Any status</option>
          <option value="pending-review">Pending review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </Select>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5 tablet:flex-row tablet:items-center tablet:gap-2">
        <label htmlFor={`${id}-requirement`} className="text-label text-text-2">
          Requirement
        </label>
        <Select
          id={`${id}-requirement`}
          value={filters.requirement}
          onChange={(event) => onChange({ requirement: event.target.value })}
          className="min-w-0 tablet:max-w-80"
        >
          <option value="">All requirements</option>
          {requirements.map((requirement) => (
            <option key={requirement.id} value={requirement.id}>
              {`${requirement.id} ${requirement.title}`}
            </option>
          ))}
        </Select>
      </div>
    </>
  );
}

export function ScenarioFilters({ filters, requirements, shown, onChange }: Props) {
  const wide = useMediaQuery('(min-width: 901px)');
  const [open, setOpen] = useState(false);
  const active = [filters.status, filters.requirement].filter(Boolean).length;

  return (
    <form
      role="search"
      aria-label="Filter scenarios"
      onSubmit={(event) => event.preventDefault()}
      className="flex flex-wrap items-center gap-x-4 gap-y-3"
    >
      <Input
        type="search"
        aria-label="Search scenarios"
        placeholder="Search IDs or titles"
        value={filters.q}
        onChange={(event) => onChange({ q: event.target.value })}
        className="min-w-0 flex-1 basis-48 tablet:max-w-72"
      />
      {wide ? (
        <Picks filters={filters} requirements={requirements} onChange={onChange} />
      ) : (
        <>
          <Button onClick={() => setOpen(true)}>
            {active ? `Filters (${String(active)})` : 'Filters'}
          </Button>
          <Sheet open={open} onClose={() => setOpen(false)} title="Filter scenarios">
            <div className="flex flex-col gap-4 pt-2">
              <Picks filters={filters} requirements={requirements} onChange={onChange} />
              <Button variant="primary" onClick={() => setOpen(false)}>
                {`Show ${counted(shown, 'scenario')}`}
              </Button>
            </div>
          </Sheet>
        </>
      )}
    </form>
  );
}
