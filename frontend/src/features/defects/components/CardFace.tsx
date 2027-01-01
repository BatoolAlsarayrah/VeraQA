import type { ReactNode } from 'react';

import { Avatar, PriorityBadge } from '@/components/domain';
import type { DefectSummary } from '@/types';

type Props = {
  defect: DefectSummary;
  title: ReactNode;
  menu?: ReactNode;
};

export function CardFace({ defect, title, menu }: Props) {
  const { id, severity, testCase, assignee } = defect;

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-body-sm text-text-2">{id}</span>
        <PriorityBadge level={severity} />
      </div>
      {title}
      <div className="flex items-center justify-between gap-2">
        <span className="text-id text-text-2">{testCase?.id}</span>
        <div className="flex items-center gap-1">
          {menu}
          <Avatar name={assignee.name} userId={assignee.id} size={24} alt={`Assigned to ${assignee.name}`} />
        </div>
      </div>
    </>
  );
}
