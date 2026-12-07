import { Tick } from '@/components/ui';
import type { ResultCounts } from '@/types';

type Props = {
  counts: ResultCounts;
};

const parts = [
  { key: 'passed', label: 'Passed', fill: 'bg-ok-fill' },
  { key: 'failed', label: 'Failed', fill: 'bg-bad-fill' },
  { key: 'blocked', label: 'Blocked', fill: 'bg-warn-fill' },
  { key: 'notRun', label: 'Not run', fill: 'bg-neutral-bg' },
] as const;

export function RunProgress({ counts }: Props) {
  const summary = parts.map(({ key, label }) => `${String(counts[key])} ${label.toLowerCase()}`);

  return (
    <section
      aria-label="Run progress"
      className="flex flex-col gap-4 rounded-panel border border-border bg-surface px-4 py-4 transition-theme tablet:px-6 tablet:py-5"
    >
      <div
        role="img"
        aria-label={summary.join(', ')}
        className="flex h-2 origin-left animate-bar-fill gap-0.5 overflow-hidden rounded-inner bg-neutral-bg"
      >
        {parts.map(
          ({ key, fill }) =>
            counts[key] > 0 && (
              <span
                key={key}
                style={{ flexGrow: counts[key] }}
                className={`${fill} basis-0 transition-[flex-grow] duration-700 ease-standard`}
              />
            ),
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 tablet:grid-cols-4">
        {parts.map(({ key, label }) => (
          <div key={key} className="flex flex-col-reverse">
            <dt className="text-caption text-text-2">{label}</dt>
            <dd className="text-title text-text">
              <Tick value={counts[key]} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
