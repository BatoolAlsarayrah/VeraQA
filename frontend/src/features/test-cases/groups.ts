import type { TestCaseSummary } from '@/types';

export type Group = { scenario: TestCaseSummary['scenario']; items: TestCaseSummary[] };

export function byScenario(items: TestCaseSummary[]): Group[] {
  const groups = new Map<string, Group>();
  for (const item of items) {
    const group = groups.get(item.scenario.id) ?? { scenario: item.scenario, items: [] };
    group.items.push(item);
    groups.set(item.scenario.id, group);
  }
  return [...groups.values()];
}
