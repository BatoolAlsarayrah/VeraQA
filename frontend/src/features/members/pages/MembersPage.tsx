import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { Button, Panel, Skeleton, useToast } from '@/components/ui';
import { useProject } from '@/hooks';

import { membersQuery } from '../api';
import { InviteDialog } from '../components/InviteDialog';
import { MemberTable } from '../components/MemberTable';
import { sentTo } from '../sent';

function Members({ projectId }: { projectId: string }) {
  const members = useQuery(membersQuery(projectId));

  if (members.isPending) {
    return (
      <Panel>
        <Skeleton lines={5} />
      </Panel>
    );
  }
  if (members.isError) {
    return (
      <Panel>
        <p className="text-text-2">Members couldn’t load. Check your connection, then try again.</p>
        <Button className="self-start" onClick={() => void members.refetch()}>
          Try again
        </Button>
      </Panel>
    );
  }
  return (
    <Panel list>
      <MemberTable projectId={projectId} members={members.data} />
    </Panel>
  );
}

export function MembersPage() {
  const { projectId = '' } = useParams();
  const project = useProject();
  const toast = useToast();
  const [inviting, setInviting] = useState(false);

  return (
    <>
      <PageHeader
        title="Members"
        lede={`Who’s on ${project?.projectName ?? 'this project'}, and what each person has right now.`}
        actions={
          <Button variant="primary" onClick={() => setInviting(true)}>
            Invite people
          </Button>
        }
      />
      <Members projectId={projectId} />
      <InviteDialog
        projectId={projectId}
        open={inviting}
        onClose={() => setInviting(false)}
        onSent={(emails) => {
          setInviting(false);
          toast(sentTo(emails));
        }}
      />
    </>
  );
}
