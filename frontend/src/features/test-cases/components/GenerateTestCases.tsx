import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button, Tick, useToast } from '@/components/ui';
import { errorMessage, paths } from '@/lib';

import { generateTestCases } from '../api';

type Props = {
  projectId: string;
  ready: number;
  variant?: 'ai' | 'primary';
};

export function GenerateTestCases({ projectId, ready, variant = 'ai' }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (ready === 0) return null;

  async function start() {
    setBusy(true);
    try {
      const jobId = await generateTestCases(projectId);
      void navigate(`${paths.generateTestCases(projectId)}?job=${encodeURIComponent(jobId)}`);
    } catch (error) {
      toast(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <Button variant={variant} loading={busy} onClick={() => void start()}>
      <span>
        Generate test cases for <Tick value={ready} /> scenarios without any test cases
      </span>
    </Button>
  );
}
