import { Link } from 'react-router';

import { DraftGroups, GapList, StatTiles } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { counted, paths } from '@/lib';
import type { ScenarioGenerationResult } from '@/types';

type Props = {
  projectId: string;
  result: ScenarioGenerationResult;
};

function lede({ read, covered, tooVague }: ScenarioGenerationResult) {
  const from = `From ${counted(read, 'approved requirement')}.`;
  if (tooVague.length === 0) return `${from} Every one is covered.`;
  const vague = tooVague.length === 1 ? '1 needs' : `${String(tooVague.length)} need`;
  return `${from} ${String(covered)} ${covered === 1 ? 'is' : 'are'} covered; ${vague} more detail before the AI can draft scenarios.`;
}

export function Generated({ projectId, result }: Props) {
  const vague = result.tooVague.length;

  return (
    <div className="flex animate-arrive flex-col gap-5">
      <PageHeader
        title={`${counted(result.drafted, 'scenario')} drafted`}
        lede={lede(result)}
        actions={
          <>
            <LinkButton to={paths.requirements(projectId)}>Back to requirements</LinkButton>
            {result.drafted > 0 && (
              <LinkButton variant="primary" to={paths.scenarios(projectId)}>
                Review scenarios
              </LinkButton>
            )}
          </>
        }
      />
      <StatTiles
        stats={[
          { value: result.drafted, label: 'Scenarios drafted' },
          { value: result.covered, of: result.read, label: 'Requirements covered' },
          { value: vague, label: 'Need more detail', warn: vague > 0 },
        ]}
      />
      {result.duplicates > 0 && (
        <p role="status" className="text-body-sm text-text-2">
          {counted(result.duplicates, 'duplicate approved requirement')} skipped; only one set of
          scenarios is generated for identical requirement text.
        </p>
      )}
      {vague > 0 && (
        <GapList
          title={`${counted(vague, 'requirement')} got no scenarios`}
          lede="They’re too vague to test. Add detail or split them, then generate again."
          gaps={result.tooVague.map(({ requirement, reason }) => ({
            id: requirement.id,
            title: requirement.title,
            reason,
            action: (
              <Link
                to={paths.requirement(projectId, requirement.id)}
                aria-label={`Open ${requirement.id}`}
                className="text-primary no-underline hover:underline"
              >
                Open
              </Link>
            ),
          }))}
        />
      )}
      {result.groups.length > 0 && (
        <DraftGroups
          label="Scenario drafts"
          unit="scenario"
          groups={result.groups.map(({ requirement, scenarios }) => ({
            id: requirement.id,
            title: requirement.title,
            to: paths.requirement(projectId, requirement.id),
            drafts: scenarios.map((scenario) => ({
              id: scenario.id,
              title: scenario.title,
              to: paths.scenario(projectId, scenario.id),
            })),
          }))}
        />
      )}
    </div>
  );
}
