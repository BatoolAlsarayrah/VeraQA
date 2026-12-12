import { StatusBadge } from '@/components/domain';
import { LinkButton } from '@/components/ui';
import { paths } from '@/lib';
import type { TraceRequirement } from '@/types';

type Props = { projectId: string; requirement: TraceRequirement; counts: string };

export function RequirementSummary({ projectId, requirement, counts }: Props) {
  return (
    <section
      aria-labelledby="trace-requirement"
      className="flex min-w-0 flex-col gap-2 rounded-panel border border-border bg-surface p-4 transition-theme tablet:px-6 tablet:py-5"
    >
      <h2 id="trace-requirement" className="flex flex-wrap items-center gap-2">
        <span className="text-id text-primary">{requirement.id}</span>{' '}
        <StatusBadge status="approved" />
      </h2>
      <p className="max-w-prose text-body-lg text-text">{requirement.text}</p>
      <p className="text-body-sm text-text-2">{`${counts}.`}</p>
      <LinkButton
        size="sm"
        to={paths.requirement(projectId, requirement.id)}
        className="mt-2 self-start"
      >
        Open requirement
      </LinkButton>
    </section>
  );
}
