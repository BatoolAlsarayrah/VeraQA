import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { Button, Panel, Skeleton, useToast } from '@/components/ui';
import { useCan, useProject } from '@/hooks';

import { membersQuery } from '../api';
import { InviteDialog } from '../components/InviteDialog';
import { MemberTable } from '../components/MemberTable';
import { sentTo } from '../sent';

function Members({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const members = useQuery({ ...membersQuery(projectId), refetchInterval: 30_000 });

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
      <MemberTable projectId={projectId} members={members.data} canManage={canManage} />
    </Panel>
  );
}

export function MembersPage() {
  const { projectId = '' } = useParams();
  const project = useProject();
  const canManage = useCan('manage');
  const toast = useToast();
  const [inviting, setInviting] = useState(false);

  return (
    <>
      <PageHeader
        title="Members"
        lede={canManage
          ? `Manage the roster for ${project?.projectName ?? 'this project'}.`
          : `See the people and roles on ${project?.projectName ?? 'this project'}.`}
        actions={canManage ? (
          <Button variant="primary" onClick={() => setInviting(true)}>
            Invite people
          </Button>
        ) : undefined}
      />
      <section aria-labelledby="current-project-members" className="flex flex-col gap-1">
        <h2 id="current-project-members" className="text-title text-text">
          {`Members in ${project?.projectName ?? 'this project'}`}
        </h2>
        <p className="text-body-sm text-text-2">
          {canManage
            ? 'Roles and invitations here apply to this project only.'
            : 'These are the members currently working in this project.'}
        </p>
      </section>
      <Members projectId={projectId} canManage={canManage} />
      {canManage && (
        <InviteDialog
          projectId={projectId}
          open={inviting}
          onClose={() => setInviting(false)}
          onSent={(emails) => {
            setInviting(false);
            toast(sentTo(emails));
          }}
        />
      )}
    </>
  );
}
