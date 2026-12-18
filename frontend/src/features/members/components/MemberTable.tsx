import type { Member } from '@/types';

import { MemberRow } from './MemberRow';

const head = 'px-3 py-2.5 text-left text-caption font-bold text-text-2 first:pl-6 last:pr-6';

export function MemberTable({ members }: { members: Member[] }) {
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
          <th scope="col" className={head}>
            Assigned now
          </th>
          <th scope="col" className={head}>
            Status
          </th>
        </tr>
      </thead>
      <tbody className="max-tablet:block [&>tr:first-child]:max-tablet:border-t-0">
        {members.map((member) => (
          <MemberRow key={member.id} member={member} />
        ))}
      </tbody>
    </table>
  );
}
