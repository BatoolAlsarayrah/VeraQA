import type { ScenarioSummary } from '@/types';

export type Group = { requirement: ScenarioSummary['requirement']; items: ScenarioSummary[] };

const rank = { critical: 0, high: 1, medium: 2, low: 3 } as const;
const order = (item: ScenarioSummary) => (item.priority ? rank[item.priority] : 4);

export function byRequirement(items: ScenarioSummary[]): Group[] {
  const groups = new Map<string, Group>();
  for (const item of items) {
    const group = groups.get(item.requirement.id) ?? { requirement: item.requirement, items: [] };
    group.items.push(item);
    groups.set(item.requirement.id, group);
  }
  return [...groups.values()].map((group) => ({
    ...group,
    items: group.items.toSorted((a, b) => order(a) - order(b)),
  }));
}
