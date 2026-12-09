import type { ComponentProps } from 'react';

import { Select } from '@/components/ui';
import type { Person } from '@/types';

type Props = Omit<ComponentProps<'select'>, 'value' | 'onChange' | 'children'> & {
  people: Person[];
  value: string | null;
  onPick: (id: string | null) => void;
};

export function AssigneeSelect({ people, value, onPick, ...props }: Props) {
  return (
    <Select {...props} value={value ?? ''} onChange={(event) => onPick(event.target.value || null)}>
      <option value="">Unassigned</option>
      {people.map((person) => (
        <option key={person.id} value={person.id}>
          {person.name}
        </option>
      ))}
    </Select>
  );
}
