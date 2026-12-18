import { useId, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn, counted } from '@/lib';

export type Filter = {
  name: string;
  label: string;
  any: string;
  value: string;
  options: { value: string; label: string }[];
  wide?: boolean;
};

type Props = {
  noun: string;
  filters: Filter[];
  onPick: (name: string, value: string) => void;
} & (
  | { search: string; shown: number; onSearch: (text: string) => void }
  | { search?: undefined; shown?: undefined; onSearch?: undefined }
);

function Selects({ filters, onPick }: Pick<Props, 'filters' | 'onPick'>) {
  const id = useId();

  return filters.map((filter) => (
    <div
      key={filter.name}
      className="flex min-w-0 flex-col gap-1.5 tablet:flex-row tablet:items-center tablet:gap-2"
    >
      <label htmlFor={`${id}-${filter.name}`} className="text-label text-text-2">
        {filter.label}
      </label>
      <Select
        id={`${id}-${filter.name}`}
        value={filter.value}
        onChange={(event) => onPick(filter.name, event.target.value)}
        className={cn(filter.wide && 'min-w-0 tablet:max-w-80')}
      >
        <option value="">{filter.any}</option>
        {filter.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  ));
}

export function ListFilters({ noun, search, filters, shown, onSearch, onPick }: Props) {
  const wide = useMediaQuery('(min-width: 901px)');
  const [open, setOpen] = useState(false);
  const active = filters.filter((filter) => filter.value).length;

  return (
    <form
      role="search"
      aria-label={`Filter ${noun}s`}
      onSubmit={(event) => event.preventDefault()}
      className="flex flex-wrap items-center gap-x-4 gap-y-3"
    >
      {onSearch && (
        <Input
          type="search"
          aria-label={`Search ${noun}s`}
          placeholder="Search IDs or titles"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          className="min-w-0 flex-1 basis-48 tablet:max-w-72"
        />
      )}
      {wide || !onSearch ? (
        <Selects filters={filters} onPick={onPick} />
      ) : (
        <>
          <Button onClick={() => setOpen(true)}>
            {active ? `Filters (${String(active)})` : 'Filters'}
          </Button>
          <Sheet open={open} onClose={() => setOpen(false)} title={`Filter ${noun}s`}>
            <div className="flex flex-col gap-4 pt-2">
              <Selects filters={filters} onPick={onPick} />
              <Button variant="primary" onClick={() => setOpen(false)}>
                {`Show ${counted(shown ?? 0, noun)}`}
              </Button>
            </div>
          </Sheet>
        </>
      )}
    </form>
  );
}
