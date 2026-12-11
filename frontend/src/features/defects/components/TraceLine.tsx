import { Link } from 'react-router';

import { LinkButton, Panel } from '@/components/ui';
import { cn, paths, when } from '@/lib';
import type { Defect } from '@/types';

type Props = { projectId: string; defect: Defect };

const inSentence = (time: string) =>
  /^(Today|Yesterday|Just now)/.test(time) ? time[0]?.toLowerCase() + time.slice(1) : time;

type Stop = { id: string; to: string; text: string; failed?: boolean };

function stops(projectId: string, { source, trace, testCase, reportedAt }: Defect): Stop[] {
  const found = source?.testCase ?? testCase;
  const list: Stop[] = [];
  if (source) {
    const run = String(source.run.number);
    const step = source.step ? `Failed at step ${String(source.step)}` : 'Failed';
    list.push({
      id: `Run ${run}`,
      to: paths.runTest(projectId, run, source.testCase.id),
      text: `${step}, ${inSentence(when(reportedAt))}`,
      failed: true,
    });
  }
  if (found)
    list.push({ id: found.id, to: paths.testCase(projectId, found.id), text: found.title });
  if (trace) {
    const { scenario, requirement } = trace;
    list.push({
      id: scenario.id,
      to: paths.scenario(projectId, scenario.id),
      text: scenario.title,
    });
    list.push({
      id: requirement.id,
      to: paths.requirement(projectId, requirement.id),
      text: requirement.title,
    });
  }
  return list;
}

export function TraceLine({ projectId, defect }: Props) {
  const line = stops(projectId, defect);
  const requirement = defect.trace?.requirement.id;
  if (line.length === 0) return null;

  return (
    <Panel title="Back along the line">
      <ol className="flex flex-col">
        {line.map((stop, index) => (
          <li key={stop.id} className="relative flex gap-3 pb-4 last:pb-0">
            {index < line.length - 1 && (
              <span
                aria-hidden
                className="absolute top-4 bottom-0 left-1.75 w-1 rounded-pill bg-line"
              />
            )}
            <span
              aria-hidden
              className={cn(
                'relative mt-px size-4.5 shrink-0 rounded-full',
                stop.failed ? 'border-3 border-bad bg-bad/50' : 'bg-line',
              )}
            />
            <div className="flex min-w-0 flex-col">
              <Link to={stop.to} className="self-start font-mono text-body-sm text-primary">
                {stop.id}
              </Link>
              <p className="text-body-sm text-text-2">{stop.text}</p>
            </div>
          </li>
        ))}
      </ol>
      {requirement && (
        <LinkButton to={`${paths.traceability(projectId)}?requirement=${requirement}`}>
          Open traceability map
        </LinkButton>
      )}
    </Panel>
  );
}
