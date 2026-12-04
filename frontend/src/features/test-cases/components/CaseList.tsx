import { LayoutGroup } from 'motion/react';

import { IdTag } from '@/components/domain';
import { paths } from '@/lib';

import type { Group } from '../groups';
import { CaseRow } from './CaseRow';

type Props = {
  projectId: string;
  groups: Group[];
  openId: string | null;
  recent: string[];
};

export function CaseList({ projectId, groups, openId, recent }: Props) {
  return (
    <nav
      aria-label="Test cases"
      className="@container overflow-clip rounded-panel border border-border bg-surface transition-theme"
    >
      <div
        aria-hidden="true"
        className="hidden grid-cols-[0.75rem_4.5rem_minmax(0,1fr)_5.5rem] gap-x-3 px-4 py-2.5 text-caption font-semibold text-text @min-[26rem]:grid"
      >
        <span className="col-start-2">ID</span>
        <span>Test case</span>
        <span>Last result</span>
      </div>
      <LayoutGroup id="cases">
        {groups.map(({ scenario, items }) => (
          <section
            key={scenario.id}
            aria-label={`${scenario.id} ${scenario.title}`}
            className="border-t border-border first:border-t-0 @min-[26rem]:first:border-t"
          >
            <h2 className="px-4 pt-3 pb-2 text-body-sm font-semibold text-text">
              <IdTag to={paths.scenario(projectId, scenario.id)}>{scenario.id}</IdTag>{' '}
              {scenario.title}
            </h2>
            <ul>
              {items.map((item) => (
                <CaseRow
                  key={item.id}
                  projectId={projectId}
                  testCase={item}
                  open={item.id === openId}
                  recent={recent.includes(item.id)}
                />
              ))}
            </ul>
          </section>
        ))}
      </LayoutGroup>
    </nav>
  );
}
