import { IdTag } from '@/components/domain';
import { paths } from '@/lib';
import type { Scenario } from '@/types';

import type { Group } from '../groups';
import { ScenarioRow } from './ScenarioRow';

type Props = {
  projectId: string;
  groups: Group[];
  canDecide: boolean;
  canManage: boolean;
  canEdit: boolean;
  recent: string[];
  focusId: string | null;
  onFocused: () => void;
  onDecided: (scenario: Scenario) => void;
};

export function ScenarioList({ projectId, groups, recent, focusId, ...row }: Props) {
  return (
    <div className="@container rounded-panel border border-border bg-surface transition-theme">
      <div className="@min-[60rem]:grid @min-[60rem]:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto_auto_auto] @min-[60rem]:gap-x-6">
        {groups.map(({ requirement, items: group }) => (
          <section
            key={requirement.id}
            aria-labelledby={`group-${requirement.id}`}
            className="@min-[60rem]:col-span-full @min-[60rem]:grid @min-[60rem]:grid-cols-subgrid"
          >
            <h2
              id={`group-${requirement.id}`}
              className="flex flex-wrap items-baseline gap-x-2 px-4 pt-4 pb-2.5 text-body-sm font-medium text-text @min-[60rem]:col-span-full"
            >
              <IdTag to={paths.requirement(projectId, requirement.id)}>{requirement.id}</IdTag>{' '}
              <span>{requirement.title}</span>
            </h2>
            <ul className="@min-[60rem]:col-span-full @min-[60rem]:grid @min-[60rem]:grid-cols-subgrid">
              {group.map((scenario) => (
                <ScenarioRow
                  key={scenario.id}
                  projectId={projectId}
                  scenario={scenario}
                  recent={recent.includes(scenario.id)}
                  focus={focusId === scenario.id}
                  {...row}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
