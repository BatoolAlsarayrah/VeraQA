import { useSession } from '@/hooks';
import type { Member } from '@/types';

import { ChangeRole } from './ChangeRole';
import { MemberRow } from './MemberRow';

const head = 'px-3 py-2.5 text-left text-caption font-bold text-text-2 first:pl-6 last:pr-6';

type Props = { projectId: string; members: Member[]; canManage: boolean };

export function MemberTable({ projectId, members, canManage }: Props) {
  const { user } = useSession();
  // The project manager changes only through Change project manager, and nobody changes their own role.
  const fixed = (member: Member) =>
    !canManage || member.status === 'invited' || member.role === 'project-manager' || member.id === user.id;

  return (
    <table aria-label="Members" className="w-full border-collapse max-tablet:block">
      <thead className="max-tablet:sr-only">
        <tr>
          <th scope="col" className={head}>
            Person
          </th>
          <th scope="col" className={head}>
            Role
          </th>
          <th scope="col" className={head}>Completed / total</th>
          {canManage && (
            <>
              <th scope="col" className={head}>Status</th>
            </>
          )}
        </tr>
      </thead>
      <tbody className="max-tablet:block [&>tr:first-child]:max-tablet:border-t-0">
        {members.map((member) => (
          <MemberRow
            key={member.id}
            member={member}
            showWorkload
            showManagerDetails={canManage}
            role={fixed(member) ? undefined : <ChangeRole projectId={projectId} member={member} />}
          />
        ))}
      </tbody>
    </table>
  );
}
