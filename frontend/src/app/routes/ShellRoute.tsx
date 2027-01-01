import { useEffect } from 'react';
import { Outlet, useLocation, useMatches } from 'react-router';

import type { Stage } from '@/components/layout';
import {
  AnalysisBanner,
  AppShell,
  PhoneHeader,
  Sidebar,
  TabBar,
  TopBar,
} from '@/components/layout';
import { IncomingMessageAlert } from '@/components/layout/TopBar/IncomingMessageAlert';
import { useCollapsedRail, useProject } from '@/hooks';
import { backFor, forgetJob } from '@/lib';
import type { Capability, JobKind } from '@/types';

import { deepestHandle, pageKey, resolve } from './handle';
import { useShell } from './useShell';

const resultStage: Record<JobKind, Stage> = {
  analysis: 'requirements',
  'scenario-generation': 'scenarios',
  'test-case-generation': 'test-cases',
};

export function ShellRoute() {
  const location = useLocation();
  const project = useProject();
  const matches = useMatches();
  const found = deepestHandle(matches);
  const { collapsed, toggle } = useCollapsedRail();
  const can = (capability: Capability) => project?.capabilities.includes(capability) ?? false;
  const projectId = project?.projectId ?? '';
  const { counts, notices, notificationsReady, onOpen, jobs } = useShell(projectId, can('upload'), can('approve'));
  const handle = found?.handle;
  const params = found?.params ?? {};
  const crumb = handle ? resolve(handle.crumb ?? handle.title, params, can) : '';
  const back =
    handle?.back &&
    backFor(
      { label: resolve(handle.back.label, params, can), to: handle.back.to(params) },
      location,
    );
  const seen = jobs.filter(
    (job) => job.status === 'done' && handle?.stage === resultStage[job.kind],
  );
  const banners = jobs.filter((job) => !seen.includes(job) && handle?.job !== job.kind);
  const forget = seen.map((job) => job.kind).join(' ');

  useEffect(() => {
    for (const kind of forget.split(' ').filter(Boolean)) forgetJob(projectId, kind as JobKind);
  }, [forget, projectId]);

  return (
    <AppShell
      narrow={handle?.narrow ?? false}
      pageKey={pageKey(matches)}
      sidebar={<Sidebar collapsed={collapsed} onToggle={toggle} counts={counts} />}
      top={
        <>
          <IncomingMessageAlert key={projectId} notices={notices} ready={notificationsReady} />
          <TopBar stage={handle?.stage} crumb={crumb} notices={notices} onOpen={onOpen} />
          <PhoneHeader back={back} notices={notices} onOpen={onOpen} />
          {banners.map((job) => (
            <AnalysisBanner key={job.id} projectId={projectId} job={job} />
          ))}
        </>
      }
      bottom={<TabBar counts={counts} />}
    >
      <Outlet />
    </AppShell>
  );
}
