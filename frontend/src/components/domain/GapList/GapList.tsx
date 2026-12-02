import { type ReactNode, useId } from 'react';

import { IdTag } from '../IdTag';

export type Gap = {
  id: string;
  title: string;
  reason: string;
  action: ReactNode;
};

type Props = {
  title: string;
  lede: string;
  gaps: Gap[];
};

export function GapList({ title, lede, gaps }: Props) {
  const heading = useId();

  return (
    <section
      aria-labelledby={heading}
      className="overflow-clip rounded-panel border border-l-3 border-border border-l-warn bg-surface transition-theme"
    >
      <div className="flex flex-col gap-1 px-4 py-4 tablet:px-6">
        <h2 id={heading} className="text-body-strong text-text">
          {title}
        </h2>
        <p className="text-body-sm text-text-2">{lede}</p>
      </div>
      <ul>
        {gaps.map((gap) => (
          <li
            key={gap.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-t border-border px-4 py-3 tablet:grid-cols-[4.5rem_minmax(0,1fr)_auto] tablet:px-6"
          >
            <IdTag className="max-tablet:col-span-2">{gap.id}</IdTag>
            <span className="flex min-w-0 flex-col max-tablet:row-start-2">
              <span className="text-body text-text">{gap.title}</span>
              <span className="text-body-sm text-text-2">{gap.reason}</span>
            </span>
            <span className="text-label max-tablet:row-start-2">{gap.action}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
