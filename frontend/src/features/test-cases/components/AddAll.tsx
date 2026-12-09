import { useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Button } from '@/components/ui';
import { runQuery, runsQuery } from '@/features/runs';
import { useCan } from '@/hooks';
import type { TestCaseSummary } from '@/types';

import { AddToRun } from './AddToRun';

type Props = {
  projectId: string;
  items: TestCaseSummary[];
};

export function AddAll({ projectId, items }: Props) {
  const canTest = useCan('test');
  const runs = useQuery(runsQuery(projectId));
  const active = (runs.data?.items ?? []).filter((run) => run.status === 'active');
  const details = useQueries({
    queries: active.map((run) => runQuery(projectId, run.number)),
  });
  const [adding, setAdding] = useState(false);

  if (!canTest || active.length === 0 || details.some((query) => !query.data)) return null;
  const inRuns = new Set(
    details.flatMap((query) => query.data?.entries.map((entry) => entry.testCase.id) ?? []),
  );
  const ids = items
    .filter((item) => item.status === 'approved' && !inRuns.has(item.id))
    .map((item) => item.id);
  if (ids.length === 0) return null;

  return (
    <>
      <Button variant="primary" onClick={() => setAdding(true)}>
        {`Add ${String(ids.length)} to a run`}
      </Button>
      <AddToRun
        projectId={projectId}
        title="Add test cases to a run"
        choices={active.map((run) => ({ run, ids }))}
        single={false}
        open={adding}
        onClose={() => setAdding(false)}
      />
    </>
  );
}
