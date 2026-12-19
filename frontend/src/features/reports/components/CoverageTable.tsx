import { useState } from 'react';
import { Link } from 'react-router';

import { Panel } from '@/components/ui';
import { paths } from '@/lib';
import type { Report } from '@/types';

type Row = Report['coverage'][number];
type Props = { projectId: string; rows: Row[] };

const FIRST = 4;
const counts = [
  { key: 'scenarios', label: 'Scenarios' },
  { key: 'testCases', label: 'Test cases' },
  { key: 'passed', label: 'Passed' },
  { key: 'openDefects', label: 'Open defects' },
] as const;

const cell = 'px-3 py-2.5 align-top first:pl-6 last:pr-6 max-tablet:p-0!';

// Requirements with open defects lead, as in Figma, so the short list shows what needs attention.
function byAttention(rows: Row[]) {
  return [...rows.filter((row) => row.openDefects > 0), ...rows.filter((row) => !row.openDefects)];
}

export function CoverageTable({ projectId, rows }: Props) {
  const [all, setAll] = useState(false);
  const sorted = byAttention(rows);
  const shown = all ? sorted : sorted.slice(0, FIRST);

  return (
    <Panel
      list
      title="Requirement coverage"
      description="Approved requirements and how far each one has been tested."
    >
      {rows.length === 0 ? (
        <p className="px-4 py-5 text-text-2 tablet:px-6">No approved requirements yet.</p>
      ) : (
        <>
          <table aria-label="Requirement coverage" className="w-full text-left">
            <thead className="border-b border-border text-caption font-bold text-text-2 max-tablet:sr-only">
              <tr>
                <th scope="col" className={cell}>
                  Requirement
                </th>
                {counts.map((count) => (
                  <th key={count.key} scope="col" className={cell}>
                    {count.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr
                  key={row.requirement.id}
                  className="border-t border-border first:border-t-0 max-tablet:grid max-tablet:grid-cols-4 max-tablet:gap-x-3 max-tablet:gap-y-2 max-tablet:px-4 max-tablet:py-3"
                >
                  <th scope="row" className={`${cell} font-normal max-tablet:col-span-4`}>
                    <span className="block text-id text-text-2">{row.requirement.id}</span>
                    <Link
                      to={paths.requirement(projectId, row.requirement.id)}
                      className="text-body wrap-anywhere text-text no-underline hover:underline"
                    >
                      {row.requirement.title}
                    </Link>
                  </th>
                  {counts.map((count) => (
                    <td key={count.key} className={`${cell} text-body text-text tabular-nums`}>
                      <span
                        aria-hidden="true"
                        className="block text-caption text-text-2 tablet:hidden"
                      >
                        {count.label}
                      </span>
                      {row[count.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > FIRST && (
            <div className="border-t border-border px-4 py-3 tablet:px-6">
              <button
                type="button"
                aria-expanded={all}
                onClick={() => setAll(!all)}
                className="cursor-pointer text-body-strong text-primary hover:underline"
              >
                {all ? 'Show fewer' : `Show all ${String(rows.length)} requirements`}
              </button>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}
