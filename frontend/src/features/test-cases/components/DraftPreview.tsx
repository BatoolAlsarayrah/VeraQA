import { useQuery } from '@tanstack/react-query';
import { type CSSProperties, Fragment } from 'react';
import { Link } from 'react-router';

import { IdTag } from '@/components/domain';
import { Skeleton } from '@/components/ui';
import { paths } from '@/lib';

import { testCaseQuery } from '../api';

type Props = {
  projectId: string;
  id: string;
};

export function DraftPreview({ projectId, id }: Props) {
  const query = useQuery(testCaseQuery(projectId, id));
  const testCase = query.data;

  if (query.isError) {
    return (
      <p className="text-body-sm text-text-2">{`${id} couldn’t load. Open it from Test cases.`}</p>
    );
  }
  if (!testCase) return <Skeleton lines={3} />;

  const { testData, steps, scenario, requirement } = testCase;

  return (
    <div className="flex flex-col gap-4">
      {testData.length > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-text-2">
          <span className="font-semibold text-text">Test data</span>
          <span>
            {testData.map((item, index) => (
              <Fragment key={item.label}>
                {index > 0 && ' · '}
                {`${item.label} `}
                <span className="font-medium text-text">{item.value}</span>
              </Fragment>
            ))}
          </span>
        </p>
      )}
      <ol aria-label={`Steps of ${id}`} className="flex flex-col gap-3.5">
        {steps.map((step, index) => (
          <li
            key={step.n}
            className="grid animate-arrive grid-cols-[1.75rem_minmax(0,1fr)] gap-3.5 [animation-delay:calc(var(--k)*70ms)]"
            style={{ '--k': index } as CSSProperties}
          >
            <span
              aria-hidden="true"
              className="grid size-7 place-items-center rounded-full border border-border bg-surface text-body-sm font-semibold text-text-2 tabular-nums transition-theme"
            >
              {step.n}
            </span>
            <div className="min-w-0 text-body text-text">
              <span className="sr-only">{`Step ${String(step.n)}: `}</span>
              {step.action}
              <p className="text-body-sm text-text-2">
                <span className="font-semibold">Expected:</span> {step.expected}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-body-sm text-text-3">
        <p>
          Traced to <IdTag to={paths.scenario(projectId, scenario.id)}>{scenario.id}</IdTag>
          {' · '}
          <IdTag to={paths.requirement(projectId, requirement.id)}>{requirement.id}</IdTag>
        </p>
        <Link
          to={paths.testCase(projectId, id)}
          className="text-label text-primary no-underline hover:underline"
        >
          {`Open ${id}`}
        </Link>
      </div>
    </div>
  );
}
