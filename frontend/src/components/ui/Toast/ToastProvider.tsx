import { type ReactNode, useCallback, useRef, useState } from 'react';

import { ToastContext, type ToastOptions } from './context';
import { Toast } from './Toast';

type Current = {
  id: number;
  message: string;
  undo?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<Current | null>(null);
  const live = useRef<Current | null>(null);
  const count = useRef(0);

  // onClose runs whenever a toast goes without Undo: it timed out, or another toast replaced it.
  const show = useCallback((next: Current | null) => {
    const last = live.current;
    live.current = next;
    setCurrent(next);
    last?.onClose?.();
  }, []);

  const toast = useCallback(
    (message: string, options?: ToastOptions) => {
      const id = ++count.current;
      show({ id, message, undo: options?.undo, onClose: options?.onClose });
      return () => {
        if (live.current?.id === id) show(null);
      };
    },
    [show],
  );

  const done = useCallback(() => show(null), [show]);

  const undo = useCallback(() => {
    const undone = live.current;
    if (!undone) return;
    undone.onClose = undefined;
    undone.undo?.();
  }, []);

  return (
    <ToastContext value={toast}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--toast-offset,1.5rem)+env(safe-area-inset-bottom))] z-60 flex justify-center px-4"
      >
        {current && (
          <Toast
            key={current.id}
            message={current.message}
            onUndo={current.undo && undo}
            onDone={done}
          />
        )}
      </div>
    </ToastContext>
  );
}
