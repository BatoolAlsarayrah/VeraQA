import { Link } from 'react-router';

import { TextWithIds } from '@/components/domain';
import { Panel } from '@/components/ui';
import { cn, counted, paths } from '@/lib';
import type { Trace } from '@/types';

type Gap = { key: string; title: string; detail: string; to: string; dot: string };

type Props = { projectId: string; gaps: Trace['gaps']; mine: string[]; requirementId: string };

const and = (ids: string[]) => ids.join(' and ');

// "Including" only when some are left out, so a full list doesn't read as a sample.
const including = (shown: number, total: number, text: string) =>
  shown < total ? `Including ${text}.` : `${text}.`;

function failures(gaps: Trace['gaps']) {
  const failed = gaps.failedOrBlocked.filter((test) => test.result === 'failed').slice(0, 2);
  const blocked = gaps.failedOrBlocked.filter((test) => test.result === 'blocked').slice(0, 1);
  const parts = [
    failed.length ? `${and(failed.map((test) => test.id))} (failed)` : '',
    ...blocked.map((test) =>
      test.blockedBy ? `${test.id} (blocked by ${test.blockedBy.id})` : `${test.id} (blocked)`,
    ),
  ].filter(Boolean);
  return including(failed.length + blocked.length, gaps.failedOrBlocked.length, and(parts));
}

function list({ projectId, gaps, mine, requirementId }: Props): Gap[] {
  const out: Gap[] = [];
  const failing = gaps.failedOrBlocked.length;
  if (failing) {
    out.push({
      key: 'failing',
      title: counted(failing, 'failed or blocked test'),
      detail: failures(gaps),
      to: paths.defects(projectId),
      dot: 'bg-bad-fill',
    });
  }
  const bare = gaps.scenariosWithoutTests;
  if (bare.length) {
    const [only] = bare;
    out.push({
      key: 'bare',
      title:
        bare.length === 1
          ? '1 scenario has no test cases'
          : `${String(bare.length)} scenarios have no test cases`,
      detail:
        bare.length === 1 && only
          ? `${only.id} ${only.title}.`
          : including(2, bare.length, and(bare.slice(0, 2).map((scenario) => scenario.id))),
      to: paths.testCases(projectId),
      dot: 'bg-warn-fill',
    });
  }
  const idle = gaps.notRun;
  if (idle.length) {
    const here = idle.filter((test) => mine.includes(test.id)).slice(0, 2);
    const shown = here.length ? here : idle.slice(0, 2);
    const ids = and(shown.map((test) => test.id));
    out.push({
      key: 'idle',
      title:
        idle.length === 1
          ? '1 test case hasn’t been run'
          : `${String(idle.length)} test cases haven’t been run`,
      detail: including(
        shown.length,
        idle.length,
        here.length ? `${ids} for ${requirementId}` : ids,
      ),
      to: paths.runs(projectId),
      dot: 'bg-warn-fill',
    });
  }
  const pending = gaps.pendingRequirements;
  if (pending) {
    out.push({
      key: 'pending',
      title:
        pending === 1
          ? '1 requirement is still pending review'
          : `${String(pending)} requirements are still pending review`,
      detail:
        pending === 1
          ? 'It can’t be traced until it’s approved.'
          : 'They can’t be traced until they’re approved.',
      to: paths.requirements(projectId),
      dot: 'border-2 border-border-2',
    });
  }
  return out;
}

export function CoverageGaps(props: Props) {
  const gaps = list(props);

  return (
    <Panel title="Coverage gaps">
      <p className="-mt-3 text-body-sm text-text-2">Across the whole project</p>
      {gaps.length === 0 ? (
        <p className="text-body text-text-2">
          Nothing missing. Every approved scenario has test cases, and every test has passed.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {gaps.map((gap) => (
            <li key={gap.key} className="py-3 first:pt-0 last:pb-0">
              <Link to={gap.to} className="group flex flex-col gap-0.5 no-underline">
                <span className="flex items-center gap-2 text-body-sm font-semibold text-text group-hover:underline">
                  <span aria-hidden className={cn('size-2 shrink-0 rounded-full', gap.dot)} />
                  {gap.title}
                </span>
                <span className="pl-4 text-body-sm text-text-2">
                  <TextWithIds>{gap.detail}</TextWithIds>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
