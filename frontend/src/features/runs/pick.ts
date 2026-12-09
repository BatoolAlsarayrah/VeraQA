import type { ScenarioRef, TestCaseSummary } from '@/types';

import { fits, type Show } from './filters';

export type Group = { scenario: ScenarioRef; items: TestCaseSummary[] };

export function groups(cases: TestCaseSummary[], show: Show, search: string) {
  const q = search.trim().toLowerCase();
  const found = (item: TestCaseSummary) =>
    !q ||
    [item.id, item.title, item.scenario.id, item.scenario.title].some((text) =>
      text.toLowerCase().includes(q),
    );
  const byScenario = new Map<string, Group>();
  for (const item of cases) {
    if (!fits(item.lastResult, show) || !found(item)) continue;
    const group = byScenario.get(item.scenario.id) ?? { scenario: item.scenario, items: [] };
    group.items.push(item);
    byScenario.set(item.scenario.id, group);
  }
  return [...byScenario.values()];
}
