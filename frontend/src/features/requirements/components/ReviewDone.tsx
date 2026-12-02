import { AllDecided } from '@/components/domain';
import { GenerateScenarios } from '@/features/scenarios';

type Props = {
  projectId: string;
  total: number;
  approved: string[];
  rejected: number;
  canGenerate: boolean;
};

export function ReviewDone({ projectId, total, approved, rejected, canGenerate }: Props) {
  const split = `${String(approved.length)} approved, ${rejected ? `${String(rejected)} rejected` : 'none rejected'}.`;
  const next = canGenerate && approved.length > 0;

  return (
    <AllDecided
      title={`All ${String(total)} requirements are decided`}
      className="min-h-80 max-tablet:-order-1 tablet:min-h-160"
      action={
        next && <GenerateScenarios projectId={projectId} approved={approved} variant="primary" />
      }
    >
      {next ? `${split} The approved ones are ready for test scenarios.` : split}
    </AllDecided>
  );
}
