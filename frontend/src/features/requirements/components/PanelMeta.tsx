import { useState } from 'react';

import {
  Avatar,
  type ChainLink,
  ChainStrip,
  PriorityBadge,
  StatusBadge,
} from '@/components/domain';
import { Button, useToast } from '@/components/ui';
import { counted } from '@/lib';
import type { Requirement } from '@/types';

import { story } from '../story';
import { EditDialog } from './EditDialog';
import { PrioritySelect } from './PrioritySelect';
import { TitleDialog } from './TitleDialog';

type Props = {
  projectId: string;
  requirement: Requirement;
  meId: string;
  canDecide: boolean;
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

export function PanelMeta({ projectId, requirement, meId, canDecide }: Props) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const { id, section, status, assignee, type, priority, confidence } = requirement;
  const meta = [
    ['Type', type === 'functional' ? 'Functional' : 'Non-functional'],
    [
      'Priority',
      canDecide ? (
        <PrioritySelect projectId={projectId} id={id} value={priority} />
      ) : priority ? (
        <PriorityBadge level={priority} />
      ) : (
        'Not set'
      ),
    ],
    ['AI confidence', confidence === null ? 'None' : `${String(Math.round(confidence * 100))}%`],
    ['Source', source(requirement)],
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-id font-medium text-primary">{id}</h2>
        {section && <span className="text-body-sm text-text-2">{section}</span>}
        <StatusBadge status={status} ai={requirement.origin === 'ai'} />
        <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
          {assignee && (
            <span className="flex items-center gap-2 text-body-sm text-text-2">
              Assigned to
              <Avatar name={assignee.name} size={24} />
              <span className="text-text">{assignee.id === meId ? 'You' : assignee.name}</span>
            </span>
          )}
          {canDecide && status !== 'approved' && (
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          {canDecide && (
            <Button variant="ghost" size="sm" onClick={() => setEditingTitle(true)}>
              Edit title
            </Button>
          )}
        </span>
      </header>
      {editing && (
        <EditDialog
          projectId={projectId}
          requirement={requirement}
          open
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            toast(`Changes to ${id} saved.`);
          }}
        />
      )}
      {editingTitle && (
        <TitleDialog
          projectId={projectId}
          requirement={requirement}
          open
          onClose={() => setEditingTitle(false)}
          onSaved={() => {
            setEditingTitle(false);
            toast(`Title for ${id} saved. Approval and scenarios were kept.`);
          }}
        />
      )}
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
