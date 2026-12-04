import { Link } from 'react-router';

import { DraftGroups, GapList, StatTiles } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { Badge, LinkButton } from '@/components/ui';
import { useCan } from '@/hooks';
import { counted, paths } from '@/lib';
import type { TestCaseGenerationResult } from '@/types';

import { typeLabel } from '../words';
import { DraftPreview } from './DraftPreview';

type Props = {
  projectId: string;
  result: TestCaseGenerationResult;
};

function lede({ read, covered, needsTestData }: TestCaseGenerationResult) {
  const from = `From ${counted(read, 'approved scenario')}.`;
  const missing = needsTestData.length;
  if (missing === 0) return `${from} Every one is covered.`;
  return `${from} ${String(covered)} ${covered === 1 ? 'is' : 'are'} covered; ${String(missing)} ${missing === 1 ? 'needs' : 'need'} test data first.`;
}

export function Generated({ projectId, result }: Props) {
  const canDecide = useCan('approve');
  const canEdit = useCan('edit');
  const canAddData = canDecide && canEdit;
  const missing = result.needsTestData.length;

  return (
    <div className="flex animate-arrive flex-col gap-5">
      <PageHeader
        title={`${counted(result.drafted, 'test case')} drafted`}
        lede={lede(result)}
        actions={
          <>
            <LinkButton to={paths.scenarios(projectId)}>Back to scenarios</LinkButton>
            {result.drafted > 0 && (
              <LinkButton variant="primary" to={paths.testCases(projectId)}>
                Review test cases
              </LinkButton>
            )}
          </>
        }
      />
      <StatTiles
        stats={[
          { value: result.drafted, label: 'Test cases drafted' },
          { value: result.covered, of: result.read, label: 'Scenarios covered' },
          { value: missing, label: 'Needs test data', warn: missing > 0 },
        ]}
      />
      {missing > 0 && (
        <GapList
          title={`${counted(missing, 'scenario')} got no test cases`}
          lede="The AI can’t write steps without the data to test against."
          gaps={result.needsTestData.map(({ scenario, reason }) => {
            const to = paths.scenario(projectId, scenario.id);
            return {
              id: scenario.id,
              title: scenario.title,
              reason,
              action: (
                <Link
                  to={canAddData ? `${to}?edit=test-data` : to}
                  aria-label={`${canAddData ? 'Add test data to' : 'Open'} ${scenario.id}`}
                  className="text-primary no-underline hover:underline"
                >
                  {canAddData ? 'Add test data' : 'Open'}
                </Link>
              ),
            };
          })}
        />
      )}
      {result.groups.length > 0 && (
        <DraftGroups
          label="Test case drafts"
          unit="test case"
          open={result.groups[0]?.testCases[0]?.id}
          groups={result.groups.map(({ scenario, testCases }) => ({
            id: scenario.id,
            title: scenario.title,
            to: paths.scenario(projectId, scenario.id),
            drafts: testCases.map((testCase) => ({
              id: testCase.id,
              title: testCase.title,
              to: paths.testCase(projectId, testCase.id),
              meta: <Badge>{typeLabel[testCase.type]}</Badge>,
              preview: <DraftPreview projectId={projectId} id={testCase.id} />,
            })),
          }))}
        />
      )}
    </div>
  );
}
