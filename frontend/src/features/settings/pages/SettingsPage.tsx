import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { PageHeader, Section } from '@/components/layout';
import { Button, Panel, Skeleton } from '@/components/ui';

import { settingsQuery } from '../api';
import { AiAnalysis } from '../components/AiAnalysis';
import { DetailsForm } from '../components/DetailsForm';
import { ReviewRules } from '../components/ReviewRules';

export function SettingsPage() {
  const { projectId = '' } = useParams();
  const settings = useQuery(settingsQuery(projectId));

  return (
    <>
      <PageHeader title="Project settings" />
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
        <div className="rounded-panel border border-border bg-surface transition-theme">
          <Section title="Details">
            <DetailsForm projectId={projectId} settings={settings.data} />
          </Section>
          <Section
            title="Review rules"
            caption="Locked rules are always on, so AI output never reaches testing unreviewed."
          >
            <ReviewRules projectId={projectId} settings={settings.data} />
          </Section>
          <Section title="AI analysis" caption="What the AI looks for when it reads a new SRS.">
            <AiAnalysis projectId={projectId} settings={settings.data} />
          </Section>
        </div>
      )}
    </>
  );
}
