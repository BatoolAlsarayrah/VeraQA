import { type ReactNode, useEffect } from 'react';
import { useBlocker } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

type Props = {
  dirty: boolean;
} & ({ id: string; title?: never } | { id?: never; title: ReactNode });

export function DiscardChanges({ id, title, dirty }: Props) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      (nextLocation.pathname !== currentLocation.pathname ||
        !new URLSearchParams(nextLocation.search).has('edit')),
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const keep = () => blocker.reset?.();

  return (
    <Dialog
      open={blocker.state === 'blocked'}
      onClose={keep}
      title={
        title ?? (
          <>
            Discard your changes to <span className="font-mono">{id}</span>?
          </>
        )
      }
      size="sm"
      actions={
        <>
          <Button onClick={keep}>Keep editing</Button>
          <Button variant="danger-fill" onClick={() => blocker.proceed?.()}>
            Discard
          </Button>
        </>
      }
    >
      <p>Your changes haven’t been saved.</p>
    </Dialog>
  );
}
