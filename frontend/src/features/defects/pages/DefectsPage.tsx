import { useQuery } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { EmptyState, Panel, Skeleton } from '@/components/ui';
import { useCan, useMediaQuery, useSession } from '@/hooks';
import type { DefectStatus, DefectSummary, Person } from '@/types';

import { defectsQuery } from '../api';
import { Board } from '../components/Board';
import { BoardFilters } from '../components/BoardFilters';
import { Cards } from '../components/Cards';
import { Moves } from '../components/Moves';
import { StatusTabs } from '../components/StatusTabs';
import { useHeld } from '../held';
import { inStatus, isStatus, label, lede, panelId, STATUSES, tabId } from '../words';

function developers(defects: DefectSummary[]) {
  const people = new Map<string, Person>();
  for (const defect of defects) people.set(defect.assignee.id, defect.assignee);
  return [...people.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function DefectsPage() {
  const { projectId = '' } = useParams();
  const workspace = useCan('workspace');
  const { user } = useSession();
  const wide = useMediaQuery('(min-width: 901px)');
  const [params, setParams] = useSearchParams();
  const query = useQuery(defectsQuery(projectId));
  const held = useHeld(projectId);

  const severity = params.get('severity') ?? '';
  const developer = workspace ? (params.get('developer') ?? '') : null;
  const asked = params.get('status');
  const status: DefectStatus = isStatus(asked) ? asked : 'open';
  const all = (query.data?.items ?? []).map(held);
  const defects = all.filter(
    (defect) =>
      (!severity || defect.severity === severity) &&
      (!developer || defect.assignee.id === developer),
  );

  function pick(name: string, value: string) {
    setParams(
      (now) => {
        const next = new URLSearchParams(now);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  }

  const empty = !workspace && query.isSuccess && all.length === 0;

  const counts = Object.fromEntries(
    STATUSES.map((each) => [each, inStatus(defects, each).length]),
  ) as Record<DefectStatus, number>;

  const filters = (
    <BoardFilters
      severity={severity}
      developer={developer}
      people={developers(all)}
      meId={user.id}
      onPick={pick}
    />
  );

  return (
    <>
      <PageHeader
        title={workspace ? 'Defects' : 'Your defects'}
        lede={query.isSuccess && !empty ? lede(all, !workspace) : undefined}
        actions={wide && query.isSuccess && !empty ? filters : undefined}
      />
      {query.isPending && (
        <Panel>
          <Skeleton lines={6} />
        </Panel>
      )}
      {query.isError && (
        <Panel>
          <p className="text-text-2">
            Defects couldn’t load. Check your connection, then try again.
          </p>
        </Panel>
      )}
      {empty && (
        <Panel>
          <EmptyState title="Nothing assigned to you">
            Defects assigned to you show up here, and you’re notified when one is.
          </EmptyState>
        </Panel>
      )}
      {query.isSuccess && !empty && (
        <Moves projectId={projectId}>
          {wide ? (
            <Board projectId={projectId} defects={defects} />
          ) : (
            <div className="flex flex-col gap-4">
              {filters}
              <StatusTabs
                value={status}
                counts={counts}
                onChange={(next) => pick('status', next)}
              />
              <div id={panelId} role="tabpanel" aria-labelledby={tabId(status)}>
                <Cards
                  projectId={projectId}
                  defects={inStatus(defects, status)}
                  label={label(status)}
                />
              </div>
            </div>
          )}
        </Moves>
      )}
    </>
  );
}
