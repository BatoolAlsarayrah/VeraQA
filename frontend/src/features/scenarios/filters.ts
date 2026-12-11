import type { ScenarioSummary } from '@/types';

export type Filters = { q: string; status: string; requirement: string };

export function filtersFrom(params: URLSearchParams): Filters {
  return {
    q: params.get('q') ?? '',
    status: params.get('status') ?? '',
    requirement: params.get('requirement') ?? '',
  };
}

export function matches(item: ScenarioSummary, { q, status, requirement }: Filters) {
  const text = q.trim().toLowerCase();
  return (
    (!status || item.status === status) &&
    (!requirement || item.requirement.id === requirement) &&
    (!text || `${item.id} ${item.title}`.toLowerCase().includes(text))
  );
}
