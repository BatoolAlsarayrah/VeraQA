import { useId } from 'react';

import { IdTag, StatusBadge } from '@/components/domain';
import { Checkbox } from '@/components/ui';
import type { Person, TestCaseSummary } from '@/types';

import { AssigneeSelect } from './AssigneeSelect';

type Props = {
  testCase: TestCaseSummary;
  people: Person[];
  on: boolean;
  assignee: string | null;
  error?: string;
  onToggle: (on: boolean) => void;
  onAssign: (id: string | null) => void;
};

export function PickRow({ testCase, people, on, assignee, error, onToggle, onAssign }: Props) {
  const { id, title, lastResult } = testCase;
  const boxId = useId();
  const errorId = `${boxId}-error`;

  return (
    <li className="grid grid-cols-[1.125rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t border-border px-4 py-3 @min-[44rem]:grid-cols-[1.125rem_minmax(0,1fr)_12rem_6.5rem] @min-[44rem]:gap-x-4 @min-[44rem]:px-6">
      <Checkbox
        id={boxId}
        checked={on}
        onChange={(event) => onToggle(event.target.checked)}
        aria-describedby={error ? errorId : undefined}
      />
      <label htmlFor={boxId} className="min-w-0 cursor-pointer">
        <IdTag>{id}</IdTag> <span className="block text-body text-text">{title}</span>
      </label>
      <AssigneeSelect
        aria-label={`Who runs ${id}`}
        people={people}
        value={assignee}
        onPick={onAssign}
        aria-invalid={error ? true : undefined}
        className="min-w-0 @max-[44rem]:col-span-2 @max-[44rem]:col-start-2 @max-[44rem]:row-start-2"
      />
      <StatusBadge
        status={lastResult}
        className="justify-self-start @max-[44rem]:col-start-3 @max-[44rem]:row-start-1 @max-[44rem]:self-start"
      />
      {error && (
        <p id={errorId} className="col-span-full text-body-sm text-bad @min-[44rem]:col-start-2">
          {error}
        </p>
      )}
    </li>
  );
}
