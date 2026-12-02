import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { EmptyState, Skeleton } from '@/components/ui';
import { HttpError } from '@/lib';

import { requirementQuery } from '../api';
import { BuiltOn } from './BuiltOn';
import { DecisionBar } from './DecisionBar';
import { Findings } from './Findings';
import { PanelMeta } from './PanelMeta';
import { Rewrite } from './Rewrite';
import { Statement } from './Statement';

type Props = {
  projectId: string;
  id: string;
  meId: string;
  canDecide: boolean;
};

const frame =
  'flex flex-col tablet:min-h-160 overflow-clip rounded-panel border border-border bg-surface transition-theme';

export function RequirementPanel({ projectId, id, meId, canDecide }: Props) {
  const query = useQuery(requirementQuery(projectId, id));
  const [active, setActive] = useState<number | null>(null);
  const requirement = query.data;

  if (!requirement) {
    const missing = query.error instanceof HttpError && query.error.status === 404;
    return (
      <section aria-label={id} className={frame}>
        <div className="p-6">
          {query.isPending && <Skeleton lines={6} />}
          {missing && (
            <EmptyState title={`${id} doesn’t exist`}>
              It may have been removed. Pick another requirement from the list.
            </EmptyState>
          )}
          {query.isError && !missing && (
            <p className="text-text-2">
              {`${id} couldn’t load. Check your connection, then try again.`}
            </p>
          )}
        </div>
      </section>
    );
  }

  const pending = requirement.status === 'pending-review';
  const open = requirement.findings.filter((finding) => !finding.resolved).length;

  return (
    <section aria-label={requirement.id} className={frame}>
      <div
        key={requirement.id}
        className="flex flex-1 animate-settle flex-col gap-5 px-4 py-4 tablet:px-6 tablet:py-5 wide:pl-12"
      >
        <PanelMeta requirement={requirement} meId={meId} />
        <Statement requirement={requirement} active={active} onActive={setActive} />
        {requirement.findings.length > 0 && (
          <Findings
            projectId={projectId}
            findings={requirement.findings}
            active={active}
            onActive={setActive}
          />
        )}
        {pending && open === 0 && (
          <p className="rounded-control bg-subtle px-3.5 py-3 text-body-sm text-text-2">
            {canDecide
              ? 'No AI findings on this one. It’s ready for your decision.'
              : 'No open AI findings on this one.'}
          </p>
        )}
        {requirement.rewrite && pending && (
          <Rewrite text={requirement.text} rewrite={requirement.rewrite.text} />
        )}
        {requirement.scenarios.length > 0 && (
          <BuiltOn projectId={projectId} scenarios={requirement.scenarios} />
        )}
      </div>
      <DecisionBar requirement={requirement} canDecide={canDecide} />
    </section>
  );
}
