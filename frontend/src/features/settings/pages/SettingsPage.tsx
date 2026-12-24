import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useParams } from 'react-router';

import { DiscardChanges } from '@/components/domain';
import { PageHeader, Section } from '@/components/layout';
import { Button, Panel, Skeleton } from '@/components/ui';
import { useCan } from '@/hooks';

import { settingsQuery } from '../api';
import { AiAnalysis } from '../components/AiAnalysis';
import { DangerZone } from '../components/DangerZone';
import { DetailsForm } from '../components/DetailsForm';
import { EnvironmentsForm } from '../components/EnvironmentsForm';
import { ReviewRules } from '../components/ReviewRules';

export function SettingsPage() {
  const { projectId = '' } = useParams();
  const settings = useQuery(settingsQuery(projectId));
  const owner = useCan('owner');
  // The Danger zone leaves with the hand-over, taking focus with it, so the page title takes it.
  const [handedOver, setHandedOver] = useState(false);
  const onHandedOver = useCallback(() => setHandedOver(true), []);
  // React Router honours one navigation blocker at a time, so the page guards every form at once.
  const [dirty, setDirty] = useState({ details: false, environments: false });
  const onDetails = useCallback((details: boolean) => setDirty((now) => ({ ...now, details })), []);
  const onEnvironments = useCallback(
    (environments: boolean) => setDirty((now) => ({ ...now, environments })),
    [],
  );

  return (
    <>
      <PageHeader title="Project settings" focusKey={handedOver ? 'handed-over' : undefined} />
      <DiscardChanges
        dirty={dirty.details || dirty.environments}
        title="Discard your changes to Project settings?"
      />
      {settings.isPending ? (
        <Panel>
          <Skeleton lines={5} />
        </Panel>
      ) : settings.isError ? (
        <Panel>
          <p className="text-text-2">
            The settings couldn’t load. Check your connection, then try again.
          </p>
          <Button className="self-start" onClick={() => void settings.refetch()}>
            Try again
          </Button>
        </Panel>
      ) : (
        <>
          <div className="rounded-panel border border-border bg-surface transition-theme">
            <Section title="Details">
              <DetailsForm projectId={projectId} settings={settings.data} onDirty={onDetails} />
            </Section>
            <Section
              title="Environments"
              caption="New test run and Run a test offer these. Changing the list doesn’t change runs that already used one."
            >
              <EnvironmentsForm
                projectId={projectId}
                environments={settings.data.environments}
                onDirty={onEnvironments}
              />
            </Section>
            <Section
              title="Review rules"
              caption="Locked rules are always on, so AI output never reaches testing unreviewed."
            >
              <ReviewRules projectId={projectId} settings={settings.data} />
            </Section>
            <Section
              title="AI analysis"
              caption="What the AI checks in new requirements and how it drafts suggested rewrites."
            >
              <AiAnalysis projectId={projectId} settings={settings.data} />
            </Section>
          </div>
          {owner && (
            <DangerZone
              projectId={projectId}
              settings={settings.data}
              onHandedOver={onHandedOver}
            />
          )}
        </>
      )}
    </>
  );
}
