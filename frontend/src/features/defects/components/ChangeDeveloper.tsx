import { Avatar } from '@/components/domain';
import { Popover } from '@/components/ui';
import { cn, counted } from '@/lib';
import type { Person } from '@/types';

export type Developer = { person: Person; open: number };

type Props = {
  id: string;
  assignee: Person;
  developers: Developer[];
  onPick: (person: Person) => void;
};

export function ChangeDeveloper({ id, assignee, developers, onPick }: Props) {
  return (
    <Popover
      label={`Assign ${id} to`}
      className="w-72 py-1.5"
      trigger={(trigger) => (
        <button
          {...trigger}
          type="button"
          aria-label="Change developer"
          className="cursor-pointer rounded-sm text-body-sm font-medium text-primary hover:underline"
        >
          Change
        </button>
      )}
    >
      <p className="px-3 pt-1 pb-1.5 text-body-sm text-text-2">Assign to</p>
      <ul className="flex flex-col gap-0.5 px-1.5">
        {developers.map(({ person, open }) => {
          const current = person.id === assignee.id;
          return (
            <li key={person.id}>
              <button
                type="button"
                aria-current={current || undefined}
                onClick={(event) => {
                  event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover();
                  onPick(person);
                }}
                className={cn(
                  'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-inner px-2 py-1.5 text-left',
                  current ? 'bg-sel' : 'hover:bg-subtle',
                )}
              >
                <Avatar name={person.name} userId={person.id} size={32} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body-sm font-semibold text-text">
                    {person.name}
                  </span>
                  <span className="text-caption text-text-2">{counted(open, 'open defect')}</span>
                </span>
                {current && <span className="text-caption text-text-2">Assigned</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </Popover>
  );
}
