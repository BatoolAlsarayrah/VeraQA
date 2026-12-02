import { LinkButton } from '@/components/ui';
import { paths } from '@/lib';

type Props = {
  projectId: string;
  total: number;
  approved: number;
  rejected: number;
  canGenerate: boolean;
};

export function AllDecided({ projectId, total, approved, rejected, canGenerate }: Props) {
  const split = `${String(approved)} approved, ${rejected ? `${String(rejected)} rejected` : 'none rejected'}.`;

  return (
    <section
      aria-labelledby="all-decided"
      className="grid min-h-80 place-items-center rounded-panel border border-border bg-surface px-6 py-12 text-center transition-theme max-tablet:-order-1 tablet:min-h-160"
    >
      <div className="flex max-w-md flex-col items-center">
        <svg width="72" height="72" viewBox="0 0 32 32" aria-hidden="true" className="mb-3.5">
          <path
            d="M5 16L12.5 23.5L27 8"
            className="animate-draw-long fill-none stroke-primary [stroke-width:2.2] [stroke-dasharray:60] [stroke-linecap:round] [stroke-linejoin:round]"
          />
          <circle
            cx="5"
            cy="16"
            r="2.6"
            className="origin-center animate-pop fill-primary [transform-box:fill-box]"
          />
          <circle
            cx="12.5"
            cy="23.5"
            r="2.6"
            className="origin-center animate-pop fill-primary [animation-delay:0.25s] [transform-box:fill-box]"
          />
          <circle
            cx="27"
            cy="8"
            r="3.2"
            className="origin-center animate-pop fill-primary [animation-delay:0.55s] [transform-box:fill-box]"
          />
        </svg>
        <h2 id="all-decided" className="text-dialog-title text-text">
          {`All ${String(total)} requirements are decided`}
        </h2>
        <p className="mt-1 mb-4 text-body text-text-2">
          {canGenerate && approved > 0
            ? `${split} The approved ones are ready for test scenarios.`
            : split}
        </p>
        {canGenerate && approved > 0 && (
          <LinkButton variant="primary" to={paths.generateScenarios(projectId)}>
            {`Generate scenarios from ${String(approved)} approved`}
          </LinkButton>
        )}
      </div>
    </section>
  );
}
