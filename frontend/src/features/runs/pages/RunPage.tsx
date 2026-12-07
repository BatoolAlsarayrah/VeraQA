import { useParams } from 'react-router';

import { RunView } from '../components/RunView';

export function RunPage() {
  const { projectId = '', runId = '' } = useParams();
  return <RunView key={runId} projectId={projectId} number={Number(runId)} />;
}
