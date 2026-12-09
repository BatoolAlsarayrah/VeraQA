import { useEffect, useRef } from 'react';

import { AllDecided } from '@/components/domain';
import { LinkButton } from '@/components/ui';
import { paths } from '@/lib';
import type { RunSummary } from '@/types';

import { runName, tally } from '../words';

type Props = {
  projectId: string;
  run: RunSummary;
};

export function Done({ projectId, run }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <AllDecided
      headingRef={heading}
      title={`You’re done with ${runName(run)}`}
      action={
        <LinkButton to={paths.run(projectId, String(run.number))} variant="primary">
          {`Back to Run ${String(run.number)}`}
        </LinkButton>
      }
    >
      {`Nothing assigned to you is left to run. Run ${String(run.number)} has ${tally(run.counts)}`}
    </AllDecided>
  );
}
