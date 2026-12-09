import type { ReactNode } from 'react';

import { Panel } from '@/components/ui';
import type { Defect } from '@/types';

import { nextStep } from '../next';

type Props = {
  defect: Defect;
  fixer: boolean;
  children?: ReactNode;
};

export function NextStep({ defect, fixer, children }: Props) {
  const { heading, text } = nextStep(defect, fixer);

  return (
    <Panel title="What happens next">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-label text-text">{heading}</h3>
        <p className="text-body text-text-2">{text}</p>
      </div>
      {children}
    </Panel>
  );
}
