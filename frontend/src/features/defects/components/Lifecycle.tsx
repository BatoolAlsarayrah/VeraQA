import { cn } from '@/lib';
import type { DefectStatus } from '@/types';

import { label } from '../words';

const ORDER: DefectStatus[] = ['open', 'in-progress', 'fixed', 'retest', 'closed'];

const rings: Partial<Record<DefectStatus, string>> = {
  open: 'border-bad',
  reopened: 'border-bad',
  invalid: 'border-text-3',
};

type Props = { status: DefectStatus };

// Reopened and Invalid go back to the start of the line, so the first node takes their name.
export function Lifecycle({ status }: Props) {
  const back = status === 'reopened' || status === 'invalid';
  const at = back ? 0 : ORDER.indexOf(status);

  return (
    <ol aria-label="Lifecycle" className="flex items-start pb-7">
      {ORDER.map((step, index) => {
        const name = index === 0 && back ? label(status) : label(step);
        const current = index === at;
        const done = index < at;
        const reached = index <= at;
        return (
          <li
            key={step}
            aria-current={current ? 'step' : undefined}
            className={cn('flex items-center', index > 0 && 'flex-1')}
          >
            {index > 0 && (
              <span aria-hidden className="mx-1 h-1 flex-1 overflow-hidden rounded-pill bg-line-l">
                <span
                  className={cn(
                    'block h-full origin-left bg-primary-fill transition-transform duration-700 ease-standard motion-reduce:transition-none',
                    reached ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </span>
            )}
            <span className="relative flex">
              <span
                aria-hidden
                className={cn(
                  'size-4 shrink-0 rounded-full border-3 transition-colors duration-300',
                  current
                    ? cn('bg-surface', rings[status] ?? 'border-primary-fill')
                    : done
                      ? 'border-primary-fill bg-primary-fill'
                      : 'border-text-3 bg-surface',
                )}
              />
              <span
                className={cn(
                  'absolute top-6 text-body-sm whitespace-nowrap',
                  index === 0
                    ? 'left-0'
                    : index === ORDER.length - 1
                      ? 'right-0'
                      : 'left-1/2 -translate-x-1/2',
                  current ? 'font-semibold text-text' : 'text-text-2 max-tablet:sr-only',
                )}
              >
                {name}
                {done && <span className="sr-only">, done</span>}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
