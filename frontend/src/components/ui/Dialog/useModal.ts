import { type RefObject, useEffect, useEffectEvent, useRef } from 'react';

export function useModal(
  ref: RefObject<HTMLDialogElement | null>,
  open: boolean,
  onClose: () => void,
) {
  const returnTo = useRef<HTMLElement | null>(null);
  const close = useEffectEvent(() => onClose());
  const isOpen = useEffectEvent(() => open);

  // Only when nothing else has taken focus meanwhile, such as a page title the close moved to.
  function restore(dialog: HTMLDialogElement) {
    const active = document.activeElement;
    if (!active || active === document.body || dialog.contains(active)) returnTo.current?.focus();
  }

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnTo.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [ref, open]);

  useEffect(() => {
    const dialog = ref.current;
    // An open dialog that unmounts never fires close, so focus would fall back to the page.
    return () => {
      if (dialog?.open) restore(dialog);
    };
  }, [ref]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    function onCancel(event: Event) {
      event.preventDefault();
      close();
    }
    function onClosed() {
      if (dialog) restore(dialog);
      if (isOpen()) close();
    }
    function onClick(event: MouseEvent) {
      const link = event.target instanceof Element && event.target.closest('a[href]');
      if (event.target === dialog || link) close();
    }

    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('close', onClosed);
    dialog.addEventListener('click', onClick);
    return () => {
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('close', onClosed);
      dialog.removeEventListener('click', onClick);
    };
  }, [ref]);
}
