import { type ReactNode, useEffect } from 'react';
import { useBlocker } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

type Props = {
  dirty: boolean;
  message?: string;
  stay?: string;
  leave?: string;
  unload?: boolean;
} & ({ id: string; title?: never } | { id?: never; title: ReactNode });

export function DiscardChanges(props: Props) {
  const { id, title, dirty, message, stay = 'Keep editing', leave, unload = true } = props;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      (nextLocation.pathname !== currentLocation.pathname ||
        !new URLSearchParams(nextLocation.search).has('edit')),
  );

  useEffect(() => {
    if (!dirty || !unload) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, unload]);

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
          <Button onClick={keep}>{stay}</Button>
          <Button variant={leave ? 'primary' : 'danger-fill'} onClick={() => blocker.proceed?.()}>
            {leave ?? 'Discard'}
          </Button>
        </>
      }
    >
      <p>{message ?? 'Your changes haven’t been saved.'}</p>
    </Dialog>
  );
}
