import { useParams } from 'react-router';

import { PageHeader } from '@/components/layout';

import { MessageThread } from '../components/MessageThread';
import { PresenceBar } from '../components/PresenceBar';

export function ProjectMessagesPage() {
  const { projectId = '' } = useParams();
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <PageHeader title="Project chat" lede="One shared space for project updates, questions, and decisions." />
      <PresenceBar projectId={projectId} />
      <MessageThread projectId={projectId} fullHeight />
    </div>
  );
}
