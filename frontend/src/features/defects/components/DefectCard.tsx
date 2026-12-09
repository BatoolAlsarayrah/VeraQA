import * as m from 'motion/react-m';
import { Link } from 'react-router';

import { Avatar, PriorityBadge } from '@/components/domain';
import { paths } from '@/lib';
import type { DefectSummary } from '@/types';

type Props = {
  projectId: string;
  defect: DefectSummary;
};

export function DefectCard({ projectId, defect }: Props) {
  const { id, title, severity, testCase, assignee } = defect;

  return (
    <m.li
      layout="position"
      layoutId={`defect-${id}`}
      transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
      className="group relative flex flex-col gap-2 rounded-sm border border-border bg-surface p-3 shadow-card outline-offset-2 outline-primary transition-[box-shadow,translate] duration-200 ease-standard hover:-translate-y-0.5 hover:shadow-card-hover has-focus-visible:outline-2 motion-reduce:hover:translate-y-0"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-body-sm text-text-2">{id}</span>
        <PriorityBadge level={severity} />
      </div>
      <Link
        to={paths.defect(projectId, id)}
        className="line-clamp-2 text-body font-medium text-pretty text-text no-underline outline-none after:absolute after:inset-0 after:rounded-sm"
      >
        {title}
      </Link>
      <div className="flex items-center justify-between gap-2">
        <span className="text-id text-text-2">{testCase?.id}</span>
        <Avatar name={assignee.name} size={24} alt={`Assigned to ${assignee.name}`} />
      </div>
    </m.li>
  );
}
