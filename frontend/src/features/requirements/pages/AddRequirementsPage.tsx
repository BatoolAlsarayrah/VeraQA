import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { PageHeader } from '@/components/layout';
import { Panel, TabPanel, Tabs } from '@/components/ui';
import { paths, queryClient } from '@/lib';

import { activeJobsQuery } from '../api';
import { UploadForm } from '../components/UploadForm';
import { WriteForm } from '../components/WriteForm';

type Mode = 'upload' | 'write';

export function AddRequirementsPage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('upload');

  function started() {
    void queryClient.invalidateQueries({ queryKey: activeJobsQuery(projectId).queryKey });
    void navigate(paths.analysis(projectId));
  }

  return (
    <>
      <PageHeader
        title="Add requirements"
        lede="Upload the SRS, or type the requirements in. The AI splits them up and flags anything unclear, missing or contradictory. Nothing is used until you approve it."
        back={{ to: paths.requirements(projectId), label: 'Requirements' }}
      />
      <Tabs
        name="add"
        label="How to add"
        tabs={[
          { id: 'upload', label: 'Upload SRS' },
          { id: 'write', label: 'Write them in' },
        ]}
        value={mode}
        onChange={setMode}
        className="tablet:self-start"
      />
      <TabPanel name="add" id={mode}>
        <Panel>
          {mode === 'upload' ? (
            <UploadForm projectId={projectId} onStarted={started} />
          ) : (
            <WriteForm projectId={projectId} onStarted={started} />
          )}
        </Panel>
      </TabPanel>
    </>
  );
}
