import type { CSSProperties } from 'react';

import { IdTag } from '@/components/domain';
import { LinkButton, Panel } from '@/components/ui';
import { useCan } from '@/hooks';
import { cn, paths } from '@/lib';
import type { Scenario } from '@/types';

import { ran } from '../story';

type Link = { id: string; to: string; text: string; mark: 'done' | 'draft' | 'bad' | 'ok' };

const marks = {
  done: 'bg-primary',
  draft: 'border-2 border-ai bg-surface',
  bad: 'bg-bad-fill',
  ok: 'bg-ok-fill',
};

function links(projectId: string, scenario: Scenario): Link[] {
  const { requirement, testCases } = scenario;
  return [
    {
      id: requirement.id,
      to: paths.requirement(projectId, requirement.id),
      text: 'Requirement, approved',
      mark: 'done',
    },
    {
      id: scenario.id,
      to: paths.scenario(projectId, scenario.id),
      text: 'This scenario',
      mark: scenario.status === 'pending-review' ? 'draft' : 'done',
    },
    ...testCases
      .filter((entry) => entry.lastRun)
      .flatMap((entry): Link[] => [
        {
          id: entry.id,
          to: paths.testCase(projectId, entry.id),
          text: ran(entry),
          mark: entry.lastResult === 'failed' ? 'bad' : 'done',
        },
        ...entry.defects.map((defect): Link => ({
          id: defect.id,
          to: paths.defect(projectId, defect.id),
          text: defect.title,
          mark: defect.status === 'closed' ? 'ok' : 'bad',
        })),
      ]),
  ];
}

export function AlongLine({ projectId, scenario }: { projectId: string; scenario: Scenario }) {
  const canTrace = useCan('trace');
  const chain = links(projectId, scenario);

  return (
    <Panel title="Along the line" className="desktop:sticky desktop:top-20">
      <ol className="flex flex-col">
        {chain.map((link, index) => (
          <li
            key={link.id}
            style={{ '--i': index } as CSSProperties}
            className="relative grid grid-cols-[1rem_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0"
          >
            {index < chain.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute top-3 bottom-0 left-[calc(0.5rem-1px)] w-0.5 origin-top animate-line-fill bg-primary [animation-delay:calc(var(--i)*120ms)]"
              />
            )}
            <span
              aria-hidden="true"
              className={cn('relative mt-0.5 size-4 rounded-full', marks[link.mark])}
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <IdTag to={link.to} className="self-start">
                {link.id}
              </IdTag>
              <span className="text-body-sm text-text-2">{link.text}</span>
            </span>
          </li>
        ))}
      </ol>
      {canTrace && (
        <LinkButton to={paths.traceability(projectId)} className="w-full">
          Open traceability map
        </LinkButton>
      )}
    </Panel>
  );
}
