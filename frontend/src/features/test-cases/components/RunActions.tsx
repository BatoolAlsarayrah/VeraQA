import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, LinkButton } from '@/components/ui';
import { runsQuery } from '@/features/runs';
import { useCan } from '@/hooks';
import { paths } from '@/lib';
import type { TestCase } from '@/types';

import { AddToRun } from './AddToRun';

type Props = {
  projectId: string;
  testCase: TestCase;
};

export function RunActions({ projectId, testCase }: Props) {
  const canTest = useCan('test');
  const runs = useQuery(runsQuery(projectId));
  const [adding, setAdding] = useState(false);
  const { id, status } = testCase;

  if (status !== 'approved' || !runs.data) return null;
  const inRuns = new Set(testCase.runs.map((run) => run.number));
  const active = runs.data.items.filter((run) => run.status === 'active');
  const current = active.find((run) => inRuns.has(run.number));
  const choices = active
    .filter((run) => !inRuns.has(run.number))
    .map((run) => ({ run, ids: [id] }));

  return (
    <>
      {canTest && choices.length > 0 && (
        <>
          <Button size="sm" onClick={() => setAdding(true)}>
            Add to test run
          </Button>
          <AddToRun
            projectId={projectId}
            title={
              <>
                Add <span className="font-mono">{id}</span> to a run
              </>
            }
            choices={choices}
            single
            open={adding}
            onClose={() => setAdding(false)}
          />
        </>
      )}
      {current && (
        <LinkButton size="sm" variant="primary" to={paths.run(projectId, String(current.number))}>
          Open <span className="font-mono font-normal">{`Run ${String(current.number)}`}</span>
        </LinkButton>
      )}
    </>
  );
}
