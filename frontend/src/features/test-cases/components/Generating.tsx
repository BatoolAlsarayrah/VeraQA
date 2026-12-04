import { useState } from 'react';
import { useNavigate } from 'react-router';

import { GenerateProgress, WhatAiDoes } from '@/components/domain';
import { PageHeader } from '@/components/layout';
import { Button, useToast } from '@/components/ui';
import { cancelJob, counted, errorMessage, paths } from '@/lib';

import type { TestCaseGeneration } from '../api';

const steps = [
  'Reads each approved scenario and the requirement behind it.',
  'Writes test cases for the normal path, wrong input and limits.',
  'Adds numbered steps, an expected result for each step, and test data.',
  'Links every test case to its scenario and requirement, and saves it as an AI draft for review.',
];

type Props = {
  projectId: string;
  job: TestCaseGeneration;
};

export function Generating({ projectId, job }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setBusy(true);
    try {
      await cancelJob(job.id);
      void navigate(paths.scenarios(projectId));
    } catch (error) {
      toast(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Generating test cases"
        lede={`Writing steps and test data for ${counted(job.items.length, 'approved scenario')}. You can leave this page; we’ll notify you when the drafts are ready.`}
        actions={
          <Button loading={busy} onClick={() => void cancel()}>
            Cancel
          </Button>
        }
      />
      <div className="grid items-start gap-5 desktop:grid-cols-[minmax(0,1fr)_minmax(15rem,20rem)]">
        <GenerateProgress
          items={job.items}
          noun="scenario"
          finished="done"
          drafting="Writing steps…"
          unit="test case"
          empty="No test cases"
          progress={job.progress}
          startedAt={job.startedAt}
        />
        <WhatAiDoes steps={steps} />
      </div>
    </>
  );
}
