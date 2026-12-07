import { IdTag } from '@/components/domain';
import { Checkbox } from '@/components/ui';
import type { Person } from '@/types';

import type { Group } from '../pick';
import { PickRow } from './PickRow';

type Props = {
  group: Group;
  people: Person[];
  selected: Set<string>;
  assignees: Record<string, string | null>;
  errors: Record<string, string>;
  onToggle: (ids: string[], on: boolean) => void;
  onAssign: (id: string, person: string | null) => void;
};

export function PickGroup({
  group,
  people,
  selected,
  assignees,
  errors,
  onToggle,
  onAssign,
}: Props) {
  const { scenario, items } = group;
  const ids = items.map((item) => item.id);
  const picked = ids.filter((id) => selected.has(id)).length;
  const label = `${scenario.id} ${scenario.title}`;

  return (
    <section aria-label={label} className="border-t border-border first:border-t-0">
      <div className="flex items-center gap-3 px-4 pt-3 pb-2 @min-[44rem]:gap-4 @min-[44rem]:px-6">
        <Checkbox
          aria-label={`Select every test case in ${scenario.id}`}
          checked={picked === ids.length}
          mixed={picked > 0 && picked < ids.length}
          onChange={(event) => onToggle(ids, event.target.checked)}
        />
        <h2 className="min-w-0 text-body-sm font-semibold text-text">
          <IdTag>{scenario.id}</IdTag> {scenario.title}
        </h2>
      </div>
      <ul>
        {items.map((item) => (
          <PickRow
            key={item.id}
            testCase={item}
            people={people}
            on={selected.has(item.id)}
            assignee={assignees[item.id] ?? null}
            error={errors[item.id]}
            onToggle={(on) => onToggle([item.id], on)}
            onAssign={(person) => onAssign(item.id, person)}
          />
        ))}
      </ul>
    </section>
  );
}
