import { IdTag, statuses } from '@/components/domain';
import { paths } from '@/lib';
import type { ScenarioSummary } from '@/types';

type Props = {
  projectId: string;
  id: string;
  cases: ScenarioSummary['testCases'];
};

export function CaseLines({ projectId, id, cases }: Props) {
  return (
    <ul
      id={id}
      className="flex basis-full animate-arrive flex-col gap-2 pl-6 text-body-sm @min-[60rem]:col-span-full @min-[60rem]:grid @min-[60rem]:grid-cols-subgrid @min-[60rem]:pl-0"
    >
      {cases.map((entry) => (
        <li
          key={entry.id}
          className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 @min-[60rem]:col-span-full @min-[60rem]:grid @min-[60rem]:grid-cols-subgrid"
        >
          <span className="flex min-w-0 items-baseline gap-3 @min-[60rem]:col-start-3 @min-[60rem]:col-end-6">
            <IdTag to={paths.testCase(projectId, entry.id)}>{entry.id}</IdTag>
            <span className="min-w-0 text-text">{entry.title}</span>
          </span>
          <span className="text-text-2 @min-[60rem]:col-span-2 @min-[60rem]:col-start-6">
            Last result: {statuses[entry.lastResult].label}
          </span>
        </li>
      ))}
    </ul>
  );
}
