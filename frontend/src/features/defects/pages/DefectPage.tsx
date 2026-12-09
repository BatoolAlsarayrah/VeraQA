import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { PriorityBadge, StatusBadge } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { EmptyState, Panel, Skeleton } from '@/components/ui';
import { useCan, useSession } from '@/hooks';
import { cn, HttpError, paths } from '@/lib';

import { defectQuery } from '../api';
import { DefectDetails } from '../components/DefectDetails';
import { DeveloperNotes } from '../components/DeveloperNotes';
import { History } from '../components/History';
import { Lifecycle } from '../components/Lifecycle';
import { NextStep } from '../components/NextStep';
import { TraceLine } from '../components/TraceLine';
import { reopenedCount } from '../next';

export function DefectPage() {
  const { projectId = '', defectId = '' } = useParams();
  const workspace = useCan('workspace');
  const canFix = useCan('fix');
  const canTrace = useCan('trace');
  const { user } = useSession();
  const query = useQuery(defectQuery(projectId, defectId));
  const back = { to: paths.defects(projectId), label: workspace ? 'Defects' : 'Your defects' };
  const defect = query.data;

  if (!defect) {
    const missing = query.error instanceof HttpError && query.error.status === 404;
    return (
      <>
        <PageHeader title={defectId} back={back} />
        <Panel>
          {query.isPending && <Skeleton lines={6} />}
          {missing && (
            <EmptyState title={`${defectId} doesn’t exist`}>
              {`It may be in another project. Pick a defect from ${back.label}.`}
            </EmptyState>
          )}
          {query.isError && !missing && (
            <p className="text-text-2">
              {`${defectId} couldn’t load. Check your connection, then try again.`}
            </p>
          )}
        </Panel>
      </>
    );
  }

  const fixer = canFix && defect.assignee.id === user.id;
  const reopened = reopenedCount(defect);

  return (
    <>
      <PageHeader
        title={defect.title}
        back={back}
        eyebrow={
          <>
            <span className="text-id text-primary">{defect.id}</span>
            <StatusBadge status={defect.status} />
            <PriorityBadge level={defect.severity} />
            {reopened && <span className="text-body-sm text-text-2">{reopened}</span>}
          </>
        }
      />
      <Panel>
        <Lifecycle status={defect.status} />
      </Panel>
      <div
        className={cn(
          'grid items-start gap-section-gap',
          canTrace && 'desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]',
        )}
      >
        <div className="flex min-w-0 flex-col gap-section-gap">
          <NextStep defect={defect} fixer={fixer} />
          <DefectDetails defect={defect} meId={user.id} />
          <DeveloperNotes notes={defect.notes} />
          <History defect={defect} />
        </div>
        {canTrace && <TraceLine projectId={projectId} defect={defect} />}
      </div>
    </>
  );
}
