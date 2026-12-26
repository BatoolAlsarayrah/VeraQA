import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button, Tick, useToast } from '@/components/ui';
import { errorMessage, paths } from '@/lib';

import { generateScenarios, scenariosQuery } from '../api';

type Props = {
  projectId: string;
  approved: string[];
  variant?: 'ai' | 'primary';
};

export function GenerateScenarios({ projectId, approved, variant = 'ai' }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const scenarios = useQuery(scenariosQuery(projectId));
  const [busy, setBusy] = useState(false);

  if (!scenarios.data) return null;
  const covered = new Set(scenarios.data.items.map((scenario) => scenario.requirement.id));
  const ready = approved.filter((id) => !covered.has(id)).length;
  if (ready === 0) return null;

  async function start() {
    setBusy(true);
    try {
      const jobId = await generateScenarios(projectId);
      void navigate(`${paths.generateScenarios(projectId)}?job=${encodeURIComponent(jobId)}`);
    } catch (error) {
      toast(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <Button variant={variant} loading={busy} onClick={() => void start()}>
      <span>
        Generate scenarios for <Tick value={ready} /> new requirements
      </span>
    </Button>
  );
}
