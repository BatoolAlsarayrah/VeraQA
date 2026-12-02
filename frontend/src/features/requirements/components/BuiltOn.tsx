import { Link } from 'react-router';

import { StatusBadge } from '@/components/domain';
import { paths } from '@/lib';
import type { Requirement } from '@/types';

type Props = {
  projectId: string;
  scenarios: Requirement['scenarios'];
};

export function BuiltOn({ projectId, scenarios }: Props) {
  return (
    <section aria-labelledby="built-on" className="flex flex-col gap-1.5">
      <h3 id="built-on" className="text-body-strong text-text">
        Scenarios built on it
      </h3>
      <ul className="border-t border-border">
        {scenarios.map((scenario) => (
          <li key={scenario.id} className="border-b border-border">
            <Link
              to={paths.scenario(projectId, scenario.id)}
              className="-mx-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-inner px-1.5 py-2.5 text-text no-underline hover:bg-subtle"
            >
              <span className="text-id text-primary">{scenario.id}</span>
              <span className="min-w-0 flex-1 text-body-sm">{scenario.title}</span>
              <StatusBadge status={scenario.status} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
