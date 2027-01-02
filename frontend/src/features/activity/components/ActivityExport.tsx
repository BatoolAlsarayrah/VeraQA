import { useState } from 'react';

import { Button, useToast } from '@/components/ui';
import { activityText, actorName, capabilitiesFor, errorMessage, request, saveFile } from '@/lib';
import { type ActivityEntry, ActivityPage, list, Project, type Project as ProjectData } from '@/types';

import type { Filters } from '../api';

type Props = { projectId: string; filters: Filters; personName: string };

const typeLabels: Record<ActivityEntry['type'], string> = {
  srs: 'SRS uploads', requirements: 'Requirements', scenarios: 'Scenarios',
  'test-cases': 'Test cases', runs: 'Test runs', defects: 'Defects',
  invalid: 'Invalid defects', blocked: 'Blocked tests',
};

const jordanDate = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Amman',
});
const jordanTime = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Amman',
});

function csvCell(value: string) {
  const safe = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

function filePart(value: string) {
  return value.normalize('NFKD').replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-|-$/g, '') || 'person';
}

async function projectActivity(project: ProjectData, filters: Filters) {
  const entries: ActivityEntry[] = [];
  let cursor = '';
  do {
    const page = await request(`/projects/${encodeURIComponent(project.id)}/activity`, ActivityPage, {
      query: {
        limit: 100,
        person: filters.person,
        ...(filters.type && { type: filters.type }),
        ...(cursor && { cursor }),
      },
    });
    entries.push(...page.items);
    cursor = page.nextCursor ?? '';
  } while (cursor);
  return entries.map((entry) => ({ project, entry }));
}

export function ActivityExport({ projectId, filters, personName }: Props) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function save() {
    setBusy(true);
    setDone(false);
    try {
      const { items: availableProjects } = await request('/projects', list(Project));
      const manageableProjects = availableProjects.filter((project) =>
        capabilitiesFor(project.role).includes('manage'),
      );
      const currentProject = manageableProjects.find((project) => project.id === projectId);
      if (!currentProject) throw new Error('The current project is not available for activity export.');
      const activities = (await Promise.all(
        manageableProjects.map((project) => projectActivity(project, filters)),
      )).flat();

      const rows = [
        ['Person', 'Project', 'Project ID', 'Date (Jordan time)', 'Time (Jordan time)', 'Work type', 'Accomplishment', 'Item ID', 'Item title'],
        ...activities.map(({ project, entry }) => [
          actorName(entry), project.name, project.id, jordanDate.format(new Date(entry.at)),
          jordanTime.format(new Date(entry.at)), typeLabels[entry.type], activityText(entry),
          entry.item.id, entry.item.title,
        ]),
      ];
      const content = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
      const filename = filters.person
        ? `${filePart(personName)}-activity-log.csv`
        : 'all-employees-activity-log.csv';
      saveFile(new Blob([content], { type: 'text/csv;charset=utf-8' }), filename);
      setDone(true);
    } catch (error) {
      toast(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span role="status" className="sr-only">{done ? 'Activity CSV downloaded' : ''}</span>
      <Button variant="secondary" onClick={() => void save()} loading={busy}>
        {filters.person ? `Download ${personName} CSV` : 'Download all activity CSV'}
      </Button>
    </>
  );
}
