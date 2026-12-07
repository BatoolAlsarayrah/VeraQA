import { useId } from 'react';
import { useNavigate } from 'react-router';

import { PageHeader } from '@/components/layout';
import { LinkButton, Select } from '@/components/ui';
import { useCan } from '@/hooks';
import { counted, paths } from '@/lib';
import type { Run, RunSummary } from '@/types';

import { onDay, runName } from '../words';
import { CloseRun } from './CloseRun';

type Props = {
  projectId: string;
  run: Run;
  runs: RunSummary[];
};

export function RunHead({ projectId, run, runs }: Props) {
  const canManage = useCan('manage');
  const navigate = useNavigate();
  const id = useId();
  const { number, name, environment, startedAt, closedAt, entries } = run;
  const started = `Started ${onDay(startedAt)}`;

  return (
    <PageHeader
      title={
        <>
          <span className="font-mono">{`Run ${String(number)}`}</span> · {name}
        </>
      }
      lede={`${counted(entries.length, 'approved test case')} on ${environment}. ${closedAt ? `${started}, closed ${onDay(closedAt)}.` : `${started}.`}`}
      actions={
        <>
          {canManage && run.status === 'active' && <CloseRun projectId={projectId} run={run} />}
          {canManage && (
            <LinkButton variant="primary" to={paths.newRun(projectId)}>
              New test run
            </LinkButton>
          )}
          {runs.length > 1 && (
            <div className="flex min-w-0 items-center gap-2">
              <label htmlFor={`${id}-run`} className="shrink-0 text-label text-text-2">
                Other runs
              </label>
              <Select
                id={`${id}-run`}
                value={String(number)}
                onChange={(event) => void navigate(paths.run(projectId, event.target.value))}
                className="min-w-0 tablet:w-64"
              >
                {runs.map((entry) => (
                  <option key={entry.number} value={entry.number}>
                    {`${runName(entry)}${entry.status === 'closed' ? ' (closed)' : ''}`}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </>
      }
    />
  );
}
