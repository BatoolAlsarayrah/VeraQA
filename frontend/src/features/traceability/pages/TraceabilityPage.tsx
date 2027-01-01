import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { EmptyState, Panel, Skeleton } from '@/components/ui';
import { useMediaQuery } from '@/hooks';

import { traceQuery } from '../api';
import { CoverageGaps } from '../components/CoverageGaps';
import { RequirementPicker } from '../components/RequirementPicker';
import { RequirementSummary } from '../components/RequirementSummary';
import { TraceabilityExport } from '../components/TraceabilityExport';
import { TraceMap } from '../components/TraceMap';
import { TraceTree } from '../components/TraceTree';
import { line, type Stop, tally } from '../line';

const LEDE = 'Follow any approved requirement along the line, from scenarios to defects.';

function testCases(root: Stop): string[] {
  return root.children.flatMap((scenario) => scenario.children.map((test) => test.id));
}

export function TraceabilityPage() {
  const { projectId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const wide = useMediaQuery('(min-width: 901px)');
  const query = useQuery(traceQuery(projectId));
  const requirements = query.data?.requirements ?? [];
  const asked = params.get('requirement');
  const allSelected = asked === 'all';
  const requirement = allSelected
    ? undefined
    : requirements.find((each) => each.id === asked) ?? requirements[0];
  const root = useMemo(
    () => (requirement ? line(projectId, requirement) : null),
    [projectId, requirement],
  );

  const pick = (id: string) => setParams({ requirement: id }, { replace: true });

  return (
    <>
      <PageHeader
        title="Traceability"
        lede={LEDE}
        actions={
          requirements.length > 0 && (
            <div className="flex flex-wrap items-end gap-2">
              <RequirementPicker
                requirements={requirements}
                value={allSelected ? 'all' : (requirement?.id ?? '')}
                onPick={pick}
              />
              <TraceabilityExport
                requirements={allSelected ? requirements : requirement ? [requirement] : []}

              />
            </div>
          )
        }
      />
      {query.isPending && (
        <Panel>
          <Skeleton lines={8} />
        </Panel>
      )}
      {query.isError && (
        <Panel>
          <p className="text-text-2">
            Traceability couldn’t load. Check your connection, then try again.
          </p>
        </Panel>
      )}
      {query.isSuccess && allSelected && (
        <Panel title="Project traceability">
          <p className="text-text-2">
            All approved requirements are selected for export. Choose one requirement to inspect its
            trace.
          </p>
        </Panel>
      )}
      {query.isSuccess && !root && !allSelected && (
        <Panel>
          <EmptyState title="Nothing to trace yet">
            Approve a requirement on Requirements to follow it along the line.
          </EmptyState>
        </Panel>
      )}
      {root &&
        (wide ? <TraceMap key={root.id} root={root} /> : <TraceTree key={root.id} root={root} />)}
      {query.data && (
        <div className="grid items-start gap-section-gap desktop:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {requirement && root && (
            <RequirementSummary
              projectId={projectId}
              requirement={requirement}
              counts={tally(root)}
            />
          )}
          <CoverageGaps
            projectId={projectId}
            gaps={query.data.gaps}
            mine={root ? testCases(root) : []}
            requirementId={requirement?.id ?? ''}
          />
        </div>
      )}
    </>
  );
}

