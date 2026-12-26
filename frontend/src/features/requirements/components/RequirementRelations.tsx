import { Link } from 'react-router';

import { paths } from '@/lib';
import type { RequirementRelation } from '@/types';

type Props = {
  projectId: string;
  relations: RequirementRelation[];
};

export function RequirementRelations({ projectId, relations }: Props) {
  if (relations.length === 0) return null;

  return (
    <section
      aria-labelledby="requirement-relations"
      className="flex flex-col gap-2 rounded-control border border-warn bg-warn-bg px-3.5 py-3"
    >
      <h3 id="requirement-relations" className="text-body-strong text-warn">
        Requirement relationships
      </h3>
      <ul className="flex flex-col gap-2">
        {relations.map((relation) => (
          <li key={`${relation.type}-${relation.related}`} className="text-body-sm text-text">
            <span className="font-semibold">
              {relation.type === 'duplicate' ? 'Duplicate' : 'Possible contradiction'}
            </span>
            {' with '}
            <Link
              to={paths.requirement(projectId, relation.related)}
              className="font-medium text-primary hover:underline"
            >
              <span className="text-id">{relation.related}</span>
              {relation.relatedTitle && <span dir="auto"> · {relation.relatedTitle}</span>}
            </Link>
            {relation.description && (
              <p dir="auto" className="mt-1 text-text-2">
                {relation.description}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
