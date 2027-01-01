import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router';

import { PriorityBadge, StatusBadge } from '@/components/domain';
import { PageHeader, usePhoneDetail } from '@/components/layout';
import { EmptyState, Panel, Skeleton, useToast } from '@/components/ui';
import { MessageThread } from '@/features/messages';
import { useCan, useMediaQuery, useProject, useSession } from '@/hooks';
import { cn, HttpError, listPath, paths } from '@/lib';
import type { DefectSummary } from '@/types';

import { addDefectEvidence, defectQuery, removeDefectEvidence } from '../api';
import { ActionBar } from '../components/ActionBar';
import { ChangeDeveloper } from '../components/ChangeDeveloper';
import { DefectDetails } from '../components/DefectDetails';
import { DeveloperNotes } from '../components/DeveloperNotes';
import { History } from '../components/History';
import { Lifecycle } from '../components/Lifecycle';
import { NextActions } from '../components/NextActions';
import { NextStep } from '../components/NextStep';
import { NoteDialog } from '../components/NoteDialog';
import { TraceLine } from '../components/TraceLine';
import { useHeld } from '../held';
import { allowed } from '../moves';
import { reopenedCount } from '../next';
import { useDevelopers } from '../useDevelopers';
import { useMove } from '../useMove';

const REASSIGNABLE = ['open', 'in-progress', 'reopened'];

const lost = (failure: unknown) =>
  failure instanceof HttpError && (failure.status === 403 || failure.status === 404);

export function DefectPage() {
  const { projectId = '', defectId = '' } = useParams();
  const workspace = useCan('workspace');
  const canManage = useCan('manage');
  const canTrace = useCan('trace');
  const capabilities = useProject()?.capabilities ?? [];
  const { user } = useSession();
  const wide = useMediaQuery('(min-width: 901px)');
  usePhoneDetail(!wide);
  const query = useQuery(defectQuery(projectId, defectId));
  const held = useHeld(projectId);
  const navigate = useNavigate();
  const toast = useToast();
  // A developer only sees their own defects, so one given to someone else while their action was
  // held is gone from their list; the page would only say it doesn't exist.
  const move = useMove(
    projectId,
    () => undefined,
    (failed: DefectSummary, failure) => {
      if (workspace || !lost(failure)) return false;
      toast(`${failed.id} is now assigned to someone else, so it’s off your list.`);
      void navigate(listPath(paths.defects(projectId)), { replace: true });
      return true;
    },
  );
  const developers = useDevelopers(projectId, canManage);
  const back = { to: paths.defects(projectId), label: workspace ? 'Defects' : 'Your defects' };
  const defect = query.data && held(query.data);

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

  const fixer = capabilities.includes('fix') && defect.assignee.id === user.id;
  const moves = allowed(defect, (capability) => capabilities.includes(capability), user.id);
  const reopened = reopenedCount(defect);
  const change = canManage && REASSIGNABLE.includes(defect.status) && developers.length > 0 && (
    <ChangeDeveloper
      id={defect.id}
      assignee={defect.assignee}
      developers={developers}
      onPick={(person) => move.assign(defect, person)}
    />
  );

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
          <NextStep
            defect={defect}
            fixer={fixer}
            moves={moves}
            error={move.error}
            onPick={(next) => move.start(defect, next)}
            pinned={!wide}
          />
          <DefectDetails
            defect={defect}
            meId={user.id}
            change={change}
            canAddEvidence={capabilities.includes('test') || fixer}
            onAddEvidence={(file) => addDefectEvidence(projectId, defect.id, file)}
            onRemoveEvidence={(attachmentId) =>
              removeDefectEvidence(projectId, defect.id, attachmentId)
            }
          />
          <DeveloperNotes notes={defect.notes} />
          <History defect={defect} />
        </div>
        {canTrace && <TraceLine projectId={projectId} defect={defect} />}
      </div>
      <MessageThread
        projectId={projectId}
        context="defect"
        itemId={defect.id}
        title="Defect discussion"
      />
      {!wide && (moves.length > 0 || move.error) && (
        <ActionBar error={move.error}>
          {moves.length > 0 && (
            <NextActions
              moves={moves}
              status={defect.status}
              onPick={(next) => move.start(defect, next)}
              pinned
            />
          )}
        </ActionBar>
      )}
      <p role="status" className="sr-only">
        {move.notice}
      </p>
      <NoteDialog ask={move.asking?.ask ?? null} onCancel={move.cancel} onConfirm={move.confirm} />
    </>
  );
}
