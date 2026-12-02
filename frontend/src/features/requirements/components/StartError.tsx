import { Link } from 'react-router';

import { FormError } from '@/components/ui';
import { HttpError, NetworkError, paths } from '@/lib';

type Props = {
  projectId: string;
  error: unknown;
};

function startMessage(error: unknown) {
  if (error instanceof HttpError) return Object.values(error.fields)[0] ?? error.message;
  if (error instanceof NetworkError) return error.message;
  return error ? 'That didn’t go through. Try again.' : null;
}

export function StartError({ projectId, error }: Props) {
  const running = error instanceof HttpError && error.status === 409;

  return (
    <div className="flex flex-col gap-2">
      <FormError message={startMessage(error)} />
      {running && (
        <Link to={paths.analysis(projectId)} className="self-start text-body-sm">
          Open the running analysis
        </Link>
      )}
    </div>
  );
}
