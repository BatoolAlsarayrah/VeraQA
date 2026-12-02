import { LayoutGroup } from 'motion/react';

import { TabPanel, Tabs } from '@/components/ui';
import type { RequirementSummary, ReviewStatus } from '@/types';

import { RailRow } from './RailRow';

export type RailTab = 'pending' | 'all';

type Props = {
  projectId: string;
  items: RequirementSummary[];
  openId: string | null;
  tab: RailTab;
  onTab: (tab: RailTab) => void;
  recent: string[];
};

const groups: { status: ReviewStatus; label: string; empty: string }[] = [
  { status: 'pending-review', label: 'Pending review', empty: 'Nothing left to review.' },
  { status: 'approved', label: 'Approved', empty: 'None approved yet.' },
  { status: 'rejected', label: 'Rejected', empty: 'None rejected.' },
];

export function RequirementRail({ projectId, items, openId, tab, onTab, recent }: Props) {
  const pending = items.filter((item) => item.status === 'pending-review').length;

  return (
    <nav
      aria-label="Requirements"
      className="flex flex-col gap-1.5 rounded-panel border border-border bg-surface p-3 transition-theme"
    >
      <Tabs
        name="rail"
        label="Show"
        tabs={[
          { id: 'pending', label: 'Pending review', count: pending },
          { id: 'all', label: 'All', count: items.length },
        ]}
        value={tab}
        onChange={onTab}
        className="w-full [&>*]:flex-1"
      />
      <LayoutGroup id="rail">
        <TabPanel name="rail" id={tab} className="flex flex-col">
          {groups.map(({ status, label, empty }) => {
            const all = items.filter((item) => item.status === status);
            const shown =
              tab === 'all' || status === 'pending-review'
                ? all
                : all.filter((item) => recent.includes(item.id) || item.id === openId);
            return (
              <section key={status} aria-label={label} className="flex flex-col">
                <h2 className="flex justify-between px-2.5 pt-2.5 pb-1 text-caption font-semibold text-text-2">
                  {label}
                  <span className="font-normal text-text-3 tabular-nums">{all.length}</span>
                </h2>
                {all.length === 0 && (
                  <p className="px-2.5 pb-1 text-caption text-text-3">{empty}</p>
                )}
                {shown.length > 0 && (
                  <ul className="flex flex-col">
                    {shown.map((item) => (
                      <RailRow
                        key={item.id}
                        projectId={projectId}
                        requirement={item}
                        open={item.id === openId}
                      />
                    ))}
                  </ul>
                )}
                {shown.length < all.length && (
                  <button
                    type="button"
                    onClick={() => onTab('all')}
                    className="cursor-pointer self-start rounded-sm px-2.5 py-1 text-caption text-primary underline-offset-3 hover:underline"
                  >
                    {`Show all ${String(all.length)} ${label.toLowerCase()}`}
                  </button>
                )}
              </section>
            );
          })}
        </TabPanel>
      </LayoutGroup>
    </nav>
  );
}
