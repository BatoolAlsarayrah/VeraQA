import { useQuery } from '@tanstack/react-query';

import { Dialog } from '@/components/ui';
import { draftDefect, reportDefect } from '@/features/defects';
import { membersQuery } from '@/features/members';
import { useCan, useSession } from '@/hooks';
import type { BlockedReason, Defect, RunTest } from '@/types';

import { reportInput, reportValues, type Source } from '../report';
import { useScreenshots } from '../useScreenshots';
import { ReportFields } from './ReportFields';

type Props = {
  projectId: string;
  test: RunTest;
  source: Source;
  actual: string;
  blockedReason: BlockedReason | null;
  environment: string;
  onClose: () => void;
  onReported: (defect: Defect) => void;
};

export function ReportDefect(props: Props) {
  const { projectId, test, source, actual, blockedReason, environment, onClose, onReported } =
    props;
  const { user } = useSession();
  const canDraftDefect = useCan('draft-defect');
  const members = useQuery(membersQuery(projectId));
  const screenshots = useScreenshots(projectId);
  const developers = (members.data ?? [])
    .filter((member) => member.role === 'developer' && member.capabilities.includes('fix'))
    .sort(
      (a, b) =>
        Number(a.capabilities.includes('manage')) - Number(b.capabilities.includes('manage')),
    );

  return (
    <Dialog open onClose={onClose} title="Report defect">
      <p className="-mt-2 text-body-sm text-text-2">
        {`The links, environment and test data come from this ${source.kind} test.`}
      </p>
      {members.isPending ? null : (
        <ReportFields
          test={test}
          source={source}
          developers={developers}
          reporterName={user.name}
          canUseAI={canDraftDefect}
          canDraft={source.kind !== 'blocked' || blockedReason !== null}
          defaults={reportValues(test, source, actual, developers[0]?.id ?? '')}
          environment={environment}
          screenshots={screenshots}
          onDraft={(actualNote) =>
            draftDefect(projectId, {
              source: {
                run: test.run.number,
                testCaseId: test.testCase.id,
                step: source.n,
                result: source.kind,
                ...(blockedReason ? { reason: blockedReason } : {}),
              },
              actualNote,
            })
          }
          onSubmit={async (values) =>
            reportDefect(
              projectId,
              reportInput(test, source, values, environment, await screenshots.ids()),
            )
          }
          onReported={onReported}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}
