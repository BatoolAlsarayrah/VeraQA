import { useState } from 'react';
import { Link } from 'react-router';

import { TextWithIds } from '@/components/domain';
import { FormError } from '@/components/ui';
import { cn, errorMessage, paths } from '@/lib';
import type { Finding, FindingKind } from '@/types';

type Props = {
  projectId: string;
  findings: Finding[];
  active: number | null;
  onActive: (n: number | null) => void;
  onResolve?: ((n: number) => Promise<unknown>) | undefined;
};

const kinds: Record<FindingKind, string> = {
  ambiguous: 'Ambiguous',
  'missing-information': 'Missing information',
  contradiction: 'Possible contradiction',
};

export function Findings({ projectId, findings, active, onActive, onResolve }: Props) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function resolve(n: number) {
    setBusy(n);
    setError(null);
    try {
      await onResolve?.(n);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="ai-flagged" className="flex flex-col gap-1.5">
      <h3 id="ai-flagged" className="text-body-strong text-text">
        What the AI flagged
      </h3>
      <FormError message={error} />
      <ol className="border-t border-border">
        {findings.map((finding) => {
          const warn = finding.kind === 'contradiction' && !finding.resolved;
          return (
            <li
              key={finding.n}
              onMouseEnter={() => onActive(finding.n)}
              onMouseLeave={() => onActive(null)}
              className={cn(
                '-mx-1.5 flex gap-3 rounded-inner border-b border-border px-1.5 py-2.5 transition-colors duration-180',
                active === finding.n && 'bg-subtle',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-full text-caption font-semibold ring-1 ring-inset',
                  finding.resolved && 'text-text-3 ring-border-2',
                  !finding.resolved && warn && 'bg-warn-bg text-warn ring-warn',
                  !finding.resolved && !warn && 'text-ai-ink ring-ai-border',
                )}
              >
                {finding.n}
              </span>
              <div className="min-w-0 flex-1 text-body-sm">
                <p
                  className={cn(
                    'font-semibold',
                    finding.resolved ? 'text-text-3' : warn ? 'text-warn' : 'text-ai-ink',
                  )}
                >
                  <span className="sr-only">{`Finding ${String(finding.n)}: `}</span>
                  {kinds[finding.kind]}
                  {finding.resolved && <span className="font-normal"> · Resolved</span>}
                </p>
                <p className={finding.resolved ? 'text-text-3' : 'text-text-2'}>
                  <TextWithIds>{finding.text}</TextWithIds>
                  {finding.related && (
                    <>
                      {' '}
                      <Link
                        to={paths.requirement(projectId, finding.related)}
                        className="font-medium text-primary"
                      >
                        Open <span className="text-id font-medium">{finding.related}</span>
                      </Link>
                    </>
                  )}
                </p>
              </div>
              {onResolve && !finding.resolved && (
                <button
                  type="button"
                  aria-busy={busy === finding.n}
                  onClick={() => void (busy === null && resolve(finding.n))}
                  className="-my-1 shrink-0 cursor-pointer self-start rounded-sm px-1.5 py-1 text-label text-text-2 hover:text-text hover:underline"
                >
                  {'Resolve '}
                  <span className="sr-only">{`finding ${String(finding.n)}`}</span>
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
