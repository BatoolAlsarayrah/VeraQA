import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { EmptyState, Skeleton } from '@/components/ui';
import { HttpError } from '@/lib';
import type { Requirement } from '@/types';

import { acceptRewrite, requirementQuery, resolveFinding } from '../api';
import { BuiltOn } from './BuiltOn';
import { DecisionBar } from './DecisionBar';
import { Findings } from './Findings';
import { PanelMeta } from './PanelMeta';
import { Rewrite } from './Rewrite';
import { Statement } from './Statement';

type Props = {
  projectId: string;
  id: string;
  meId: string;
  canDecide: boolean;
  next: string | null;
  focus: boolean;
  onFocused: () => void;
  onDecided: (requirement: Requirement) => void;
  onSkip: () => void;
};

type Taken = { id: string; before: string; after: string };

const frame =
  'flex flex-col tablet:min-h-160 overflow-clip rounded-panel border border-border bg-surface outline-none transition-theme';

export function RequirementPanel({
  projectId,
  id,
  meId,
  canDecide,
  focus,
  onFocused,
  ...decide
}: Props) {
  const query = useQuery(requirementQuery(projectId, id));
  const [active, setActive] = useState<number | null>(null);
  const [taken, setTaken] = useState<Taken | null>(null);
  const section = useRef<HTMLElement>(null);
  const requirement = query.data;
  const loaded = Boolean(requirement);

  useEffect(() => {
    if (!focus || !loaded) return;
    section.current?.focus();
    onFocused();
  }, [focus, loaded, id, onFocused]);

  if (!requirement) {
    const missing = query.error instanceof HttpError && query.error.status === 404;
    return (
      <section aria-label={id} className={frame}>
        <div className="p-6">
          {query.isPending && <Skeleton lines={6} />}
          {missing && (
            <EmptyState title={`${id} doesn’t exist`}>
              It may have been removed. Pick another requirement from the list.
            </EmptyState>
          )}
          {query.isError && !missing && (
            <p className="text-text-2">
              {`${id} couldn’t load. Check your connection, then try again.`}
            </p>
          )}
        </div>
      </section>
    );
  }

  const pending = requirement.status === 'pending-review';
  const open = requirement.findings.filter((finding) => !finding.resolved).length;
  const canChange = canDecide && pending;
  const accepted = taken?.id === requirement.id ? taken : null;

  async function accept(text?: string) {
    if (!requirement?.rewrite) return;
    const before = requirement.text;
    const saved = await acceptRewrite(projectId, requirement.id, text);
    setTaken({ id: saved.id, before, after: saved.text });
    section.current?.focus({ preventScroll: true });
  }

  return (
    <section ref={section} tabIndex={-1} aria-label={requirement.id} className={frame}>
      <div
        key={requirement.id}
        className="flex flex-1 animate-settle flex-col gap-5 px-4 py-4 tablet:px-6 tablet:py-5 wide:pl-12"
      >
        <PanelMeta
          projectId={projectId}
          requirement={requirement}
          meId={meId}
          canDecide={canDecide}
        />
        <Statement requirement={requirement} active={active} onActive={setActive} />
        {requirement.findings.length > 0 && (
          <Findings
            projectId={projectId}
            findings={requirement.findings}
            active={active}
            onActive={setActive}
            onResolve={
              canChange ? (n: number) => resolveFinding(projectId, requirement.id, n) : undefined
            }
          />
        )}
        {pending && open === 0 && !accepted && (
          <p className="rounded-control bg-subtle px-3.5 py-3 text-body-sm text-text-2">
            {canDecide
              ? 'No AI findings on this one. It’s ready for your decision.'
              : 'No open AI findings on this one.'}
          </p>
        )}
        {requirement.rewrite && pending && (
          <Rewrite
            text={requirement.text}
            rewrite={requirement.rewrite.text}
            onAccept={canChange ? accept : undefined}
          />
        )}
        {accepted && pending && (
          <Rewrite text={accepted.before} rewrite={accepted.after} accepted />
        )}
        {requirement.scenarios.length > 0 && (
          <BuiltOn projectId={projectId} scenarios={requirement.scenarios} />
        )}
      </div>
      <DecisionBar
        key={requirement.id}
        projectId={projectId}
        requirement={requirement}
        canDecide={canDecide}
        {...decide}
      />
    </section>
  );
}
