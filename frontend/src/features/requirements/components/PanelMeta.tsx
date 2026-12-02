import {
  Avatar,
  type ChainLink,
  ChainStrip,
  PriorityBadge,
  StatusBadge,
} from '@/components/domain';
import { counted } from '@/lib';
import type { Requirement } from '@/types';

import { story } from '../story';

type Props = {
  requirement: Requirement;
  meId: string;
};

function chain({ status, scenarios }: Requirement): ChainLink[] {
  const approved = scenarios.filter((entry) => entry.status === 'approved').length;
  const later = approved ? 'See traceability' : 'Not started';
  const requirement: Record<Requirement['status'], ChainLink> = {
    'pending-review': { label: 'Requirement', state: 'Pending review', mark: 'draft' },
    approved: { label: 'Requirement', state: 'Approved', mark: 'done' },
    rejected: { label: 'Requirement', state: 'Rejected', mark: 'stopped' },
  };
  return [
    requirement[status],
    {
      label: 'Scenarios',
      state: scenarios.length
        ? approved
          ? counted(approved, 'approved', 'approved')
          : 'Pending review'
        : 'Not started',
      mark: approved ? 'done' : 'none',
    },
    { label: 'Test cases', state: later, mark: 'none' },
    { label: 'Test runs', state: later, mark: 'none' },
    { label: 'Defects', state: later, mark: 'none' },
  ];
}

function source({ source, origin }: Requirement) {
  if (!source.file) return origin === 'person' ? 'Typed in' : 'Typed in, split by AI';
  return [source.file, source.section, source.page && `page ${String(source.page)}`]
    .filter(Boolean)
    .join(', ');
}

export function PanelMeta({ requirement, meId }: Props) {
  const { id, section, status, assignee, type, priority, confidence } = requirement;
  const meta = [
    ['Type', type === 'functional' ? 'Functional' : 'Non-functional'],
    ['Priority', priority ? <PriorityBadge level={priority} /> : 'Not set'],
    ['AI confidence', confidence === null ? 'None' : `${String(Math.round(confidence * 100))}%`],
    ['Source', source(requirement)],
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-id font-medium text-primary">{id}</h2>
        {section && <span className="text-body-sm text-text-2">{section}</span>}
        <StatusBadge status={status} ai={requirement.origin === 'ai'} />
        {assignee && (
          <span className="ml-auto flex items-center gap-2 text-body-sm text-text-2">
            Assigned to
            <Avatar name={assignee.name} size={24} />
            <span className="text-text">{assignee.id === meId ? 'You' : assignee.name}</span>
          </span>
        )}
      </header>
      <ChainStrip label={`Where ${id} is in the workflow`} links={chain(requirement)} />
      <div className="flex flex-col gap-1.5">
        <dl className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-4 gap-y-2">
          {meta.map(([term, value]) => (
            <div key={term} className="min-w-0">
              <dt className="text-caption text-text-2">{term}</dt>
              <dd className="mt-0.5 text-body-sm font-medium text-text">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-caption text-text-2">{story(requirement)}</p>
      </div>
    </div>
  );
}
