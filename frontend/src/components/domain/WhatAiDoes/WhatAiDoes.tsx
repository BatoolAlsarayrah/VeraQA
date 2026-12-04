import { Panel } from '@/components/ui/Panel';

type Props = {
  steps: string[];
};

export function WhatAiDoes({ steps }: Props) {
  return (
    <Panel title="What the AI does" level={2}>
      <ol className="flex flex-col gap-3">
        {steps.map((step, index) => (
          <li key={step} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 text-body-sm">
            <span className="font-semibold text-text-2 tabular-nums">{index + 1}</span>
            <span className="text-text-2">{step}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
