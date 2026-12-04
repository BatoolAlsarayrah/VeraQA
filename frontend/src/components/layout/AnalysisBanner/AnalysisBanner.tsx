import { Link } from 'react-router';

import { counted, paths } from '@/lib';
import type { Job } from '@/types';

type Props = {
  projectId: string;
  job: Job;
};

function ready(drafted: number, noun: string) {
  return `${counted(drafted, `${noun} draft`)} ${drafted === 1 ? 'is' : 'are'} ready for review`;
}

function wording(projectId: string, job: Job) {
  const done = job.status === 'done';
  const progress = `?job=${encodeURIComponent(job.id)}`;

  if (job.kind === 'analysis') {
    const { files, result } = job;
    const subject =
      files.length > 1 ? `${String(files.length)} files` : (files[0] ?? 'your requirements');
    const issues = result
      ? result.ambiguous + result.missingInformation + result.contradictions
      : 0;
    return done
      ? {
          text: `Analysis complete: ${counted(result?.requirements ?? 0, 'requirement')}, ${counted(issues, 'issue')}`,
          label: 'Review',
          to: paths.requirements(projectId),
        }
      : {
          text: `Analyzing ${subject}, step ${String(job.step + 1)} of ${String(job.steps.length)}`,
          label: 'Open analysis',
          to: paths.analysis(projectId),
        };
  }

  const read = job.items.filter((item) => item.progress === 'done').length;
  const total = String(job.items.length);

  if (job.kind === 'scenario-generation') {
    return done
      ? {
          text: ready(job.result?.drafted ?? 0, 'scenario'),
          label: 'Review',
          to: paths.scenarios(projectId),
        }
      : {
          text: `Drafting test scenarios, ${String(read)} of ${total} requirements read`,
          label: 'Open progress',
          to: paths.generateScenarios(projectId) + progress,
        };
  }

  return done
    ? {
        text: ready(job.result?.drafted ?? 0, 'test case'),
        label: 'Review',
        to: paths.testCases(projectId),
      }
    : {
        text: `Writing test cases, ${String(read)} of ${total} scenarios done`,
        label: 'Open progress',
        to: paths.generateTestCases(projectId) + progress,
      };
}

export function AnalysisBanner({ projectId, job }: Props) {
  const { text, label, to } = wording(projectId, job);

  return (
    <div
      role="status"
      className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 bg-ai-bg px-4 py-2 text-ai-ink transition-theme tablet:px-6 desktop:px-page-inline"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="size-1.75 shrink-0 rounded-full border-[1.5px] border-ai"
        />
        <span className="text-body-strong leading-5 font-bold">{text}</span>
      </span>
      <Link
        to={to}
        className="-mx-1.5 rounded-sm px-1.5 py-2 text-label text-primary no-underline hover:underline"
      >
        {label}
      </Link>
    </div>
  );
}
