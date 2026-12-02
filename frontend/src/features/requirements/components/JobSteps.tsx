import { Icon } from '@/components/domain';
import { cn } from '@/lib';
import type { JobStep } from '@/types';

type Props = {
  steps: JobStep[];
  stoppedAt: number | null;
};

const spoken = { done: 'Done', running: 'In progress', waiting: 'Waiting' };

function Marker({ status, stopped }: { status: JobStep['status']; stopped: boolean }) {
  if (stopped) {
    return (
      <span className="relative z-1 grid size-6 place-items-center rounded-full border-2 border-bad bg-surface text-bad">
        <Icon name="warning" size={14} />
      </span>
    );
  }
  return (
    <span
      className={cn(
        'relative z-1 grid size-6 place-items-center rounded-full border-4 transition-colors duration-300',
        status === 'done' && 'border-primary bg-primary text-on-p',
        status === 'running' && 'animate-halo border-ai bg-surface shadow-halo-ai',
        status === 'waiting' && 'border-border-2 bg-surface',
      )}
    >
      {status === 'done' && (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="24"
            className="animate-draw"
          />
        </svg>
      )}
    </span>
  );
}

export function JobSteps({ steps, stoppedAt }: Props) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => {
        const stopped = index === stoppedAt;
        const quiet = step.status === 'waiting' && !stopped;
        return (
          <li
            key={step.label}
            className="relative grid grid-cols-[1.5rem_minmax(0,1fr)] gap-4 pb-7 last:pb-0"
          >
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-3 -bottom-3 left-2.5 w-1 transition-colors duration-500',
                  step.status === 'done' ? 'bg-primary' : 'bg-border',
                )}
              />
            )}
            <span aria-hidden="true">
              <Marker status={step.status} stopped={stopped} />
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  'leading-6',
                  quiet ? 'font-medium text-text-3' : 'font-semibold text-text',
                )}
              >
                {step.label}
                <span className="sr-only">. {stopped ? 'Stopped' : spoken[step.status]}</span>
              </p>
              {step.status === 'done' && step.detail && (
                <p className="animate-fade-in text-body-sm text-text-2">{step.detail}</p>
              )}
              {step.status === 'running' && (
                <p className="text-body-sm text-text-2">Working on it</p>
              )}
              {stopped && <p className="text-body-sm text-bad">Stopped here</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
