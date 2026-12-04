import { Avatar, ChainStrip, StatusBadge } from '@/components/domain';
import type { TestCase } from '@/types';

import { chain } from '../story';

type Props = {
  testCase: TestCase;
  meId: string;
  editing?: boolean;
};

export function CaseHead({ testCase, meId, editing = false }: Props) {
  const { id, status, origin, lastResult, runs, assignee, title } = testCase;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-id font-medium text-primary">{id}</span>
        <StatusBadge status={status} ai={origin === 'ai'} />
        {runs.length > 0 && (
          <span className="flex items-center gap-2 text-body-sm text-text-2">
            Last result
            <StatusBadge status={lastResult} />
          </span>
        )}
        {assignee && (
          <span className="ml-auto flex items-center gap-2 text-body-sm text-text-2">
            Assigned to
            <Avatar name={assignee.name} size={24} />
            <span className="text-text">{assignee.id === meId ? 'You' : assignee.name}</span>
          </span>
        )}
      </header>
      <ChainStrip label={`Where ${id} is in the workflow`} links={chain(testCase)} />
      {!editing && <h2 className="text-title text-text">{title}</h2>}
    </div>
  );
}
