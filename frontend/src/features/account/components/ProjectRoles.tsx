import { useSession } from '@/hooks';
import { roleLabels } from '@/lib';

export function ProjectRoles() {
  const { memberships } = useSession();

  return (
    <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2.5">
      {memberships.map((entry) => (
        <div key={entry.projectId} className="contents">
          <dt className="font-medium text-text">{entry.projectName}</dt>
          <dd className="text-body-sm text-text-2">{roleLabels[entry.role]}</dd>
        </div>
      ))}
    </dl>
  );
}
