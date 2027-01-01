import type { ReactNode } from 'react';

import { Avatar } from '@/components/domain';
import { Badge } from '@/components/ui';
import { cn, roleLabels } from '@/lib';
import type { Member } from '@/types';

import { Assigned } from './Assigned';

const cell = 'px-3 py-2.5 align-middle first:pl-6 last:pr-6 max-tablet:p-0!';

type Props = {
  member: Member;
  role?: ReactNode;
  showManagerDetails?: boolean;
  showWorkload?: boolean;
};

export function MemberRow({ member, role, showManagerDetails = true, showWorkload = true }: Props) {
  const invited = member.status === 'invited';
  const accepted = member.status === 'accepted';

  return (
    <tr className="border-t border-border max-tablet:grid max-tablet:grid-cols-[minmax(0,1fr)_auto] max-tablet:items-center max-tablet:gap-x-3 max-tablet:gap-y-2 max-tablet:px-4 max-tablet:py-3">
      <th scope="row" className={cn(cell, 'text-left font-normal')}>
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={member.name} userId={member.status === 'invited' ? undefined : member.id} />
          <span className="flex min-w-0 flex-col">
            <span className="text-body-strong wrap-anywhere text-text">{member.name}</span>
            {showManagerDetails && !invited && member.email && (
              <span className="text-caption wrap-anywhere text-text-2">{member.email}</span>
            )}
          </span>
        </span>
      </th>
      <td className={cn(cell, 'text-text max-tablet:col-span-2')}>
        {role ?? roleLabels[member.role]}
      </td>
      {showWorkload && (
        <td className={cn(cell, 'text-text max-tablet:col-span-2')}>
          {invited
            ? 'Not yet joined'
            : member.workload
              ? <Assigned workload={member.workload} />
              : 'No workload data'}
        </td>
      )}
      {showManagerDetails && (
        <>
          <td className={cn(cell, 'max-tablet:col-start-2 max-tablet:row-start-1')}>
            {invited ? (
              <Badge tone="warn">Invited · awaiting response</Badge>
            ) : accepted ? (
              <Badge tone="ok">Accepted invitation</Badge>
            ) : (
              <Badge tone="ok">Active</Badge>
            )}
          </td>
        </>
      )}
    </tr>
  );
}
