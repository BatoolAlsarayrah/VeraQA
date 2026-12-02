import { AllDecided } from '@/components/domain';
import { LinkButton } from '@/components/ui';
import { paths } from '@/lib';

type Props = {
  projectId: string;
  total: number;
  approved: number;
  rejected: number;
  canGenerate: boolean;
};

export function ReviewDone({ projectId, total, approved, rejected, canGenerate }: Props) {
  const split = `${String(approved)} approved, ${rejected ? `${String(rejected)} rejected` : 'none rejected'}.`;
  const next = canGenerate && approved > 0;

  return (
    <AllDecided
      title={`All ${String(total)} requirements are decided`}
      className="min-h-80 max-tablet:-order-1 tablet:min-h-160"
      action={
        next && (
          <LinkButton variant="primary" to={paths.generateScenarios(projectId)}>
            {`Generate scenarios from ${String(approved)} approved`}
          </LinkButton>
        )
      }
    >
      {next ? `${split} The approved ones are ready for test scenarios.` : split}
    </AllDecided>
  );
}
