import { useState } from 'react';

import { Button, useToast } from '@/components/ui';
import { errorMessage, saveFile } from '@/lib';
import type { TraceRequirement } from '@/types';

type Props = { requirements: TraceRequirement[] };

const header = [
  'Requirement ID',
  'Requirement Description',
  'Source / Priority',
  'Test Case IDs',
  'Execution Status',
  'Defect / Bug IDs',
];

function safe(value: string) {
  const first = value.trimStart().charAt(0);
  return ['=', '+', '-', '@'].includes(first) ? `'${value}` : value;
}

function requirementRow(requirement: TraceRequirement) {
  const testCases = requirement.scenarios.flatMap((scenario) => scenario.testCases);
  const result = testCases.map((testCase) => testCase.lastResult);
  let executionStatus = 'Not Run';
  if (result.includes('failed')) executionStatus = 'Failed';
  else if (result.includes('blocked')) executionStatus = 'Blocked';
  else if (result.length > 0 && result.every((item) => item === 'passed')) executionStatus = 'Passed';

  const sourceDetails = [
    requirement.source?.file,
    requirement.source?.section,
    requirement.source?.page == null ? null : `page ${requirement.source.page}`,
  ].filter(Boolean);
  const sourcePriority = [
    sourceDetails.length ? sourceDetails.join(' / ') : null,
    requirement.priority ? `Priority: ${requirement.priority}` : null,
  ].filter(Boolean).join(' | ');
  const testCaseIds = [...new Set(testCases.map((testCase) => testCase.id))].join(', ');
  const defectIds = [...new Set(testCases.flatMap((testCase) => [
    ...testCase.defects.map((defect) => defect.id),
    ...(testCase.blockedBy ? [testCase.blockedBy.id] : []),
  ]))].join(', ');

  return [
    requirement.id,
    requirement.title,
    sourcePriority,
    testCaseIds,
    executionStatus,
    defectIds,
  ];
}

export function TraceabilityExport({ requirements }: Props) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function save() {
    setBusy(true);
    setDone(false);
    try {
      const XLSX = await import('xlsx');
      const rows = requirements.map(requirementRow);
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.aoa_to_sheet([header, ...rows.map((row) => row.map(safe))]);
      worksheet['!cols'] = [
        { wch: 18 },
        { wch: 56 },
        { wch: 48 },
        { wch: 42 },
        { wch: 20 },
        { wch: 36 },
      ];
      XLSX.utils.book_append_sheet(workbook, worksheet, 'RTM');

      const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
      const name = requirements.length === 1
        ? `${requirements[0]?.id}-traceability.xlsx`
        : 'all-traceability.xlsx';
      saveFile(
        new Blob([bytes], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        name,
      );
      setDone(true);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span role="status" className="sr-only">
        {done ? 'Traceability Excel downloaded' : ''}
      </span>
      <Button
        variant="secondary"
        size="sm"
        className="min-h-10 tablet:min-h-10"
        onClick={() => void save()}
        loading={busy}
        disabled={requirements.length === 0}
      >
        Download traceability Excel
      </Button>
    </>
  );
}
