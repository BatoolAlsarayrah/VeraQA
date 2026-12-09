import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/ui';
import { errorMessage, type Held, hold } from '@/lib';
import type { DefectStatus, DefectSummary } from '@/types';

import { act } from './api';
import { heldKey, place } from './held';
import { ask, done, type Move } from './moves';
import { label } from './words';

type Asking = { defect: DefectSummary; move: Move };

export function useMove(projectId: string, onMoved: (id: string, status: DefectStatus) => void) {
  const toast = useToast();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const live = useRef(new Set<Held<unknown>>());

  // Leaving the page sends whatever is still held, and the toast goes with it.
  useEffect(() => {
    const held = live.current;
    return () => {
      for (const each of held) each.flush();
    };
  }, []);

  function commit(defect: DefectSummary, move: Move, note: string | null) {
    setError(null);
    const release = place(projectId, defect.id, move.to);
    let close: () => void = () => undefined;
    let settled = false;

    const failed = (failure: unknown) => {
      release();
      setError(errorMessage(failure));
    };
    const settle = (sending: Promise<unknown>) => {
      if (settled) return;
      settled = true;
      sending.then(release, failed).finally(() => live.current.delete(held));
    };
    const held: Held<unknown> = hold(
      heldKey(projectId, defect.id),
      () => act(projectId, defect.id, move.action, note),
      (sending) => {
        close();
        settle(sending);
      },
    );
    live.current.add(held);

    close = toast(done(move, defect.id), {
      undo: () => {
        if (!held.cancel()) return;
        live.current.delete(held);
        release();
        setNotice(`Undone. ${defect.id} is back in ${label(defect.status)}.`);
        onMoved(defect.id, defect.status);
      },
      onClose: () => settle(held.send()),
    });
    onMoved(defect.id, move.to);
  }

  function start(defect: DefectSummary, move: Move) {
    if (ask(move, defect)) setAsking({ defect, move });
    else commit(defect, move, null);
  }

  return {
    start,
    error,
    notice,
    asking: asking && { ...asking, ask: ask(asking.move, asking.defect) },
    cancel: () => {
      if (asking) onMoved(asking.defect.id, asking.defect.status);
      setAsking(null);
    },
    confirm: (note: string) => {
      if (!asking) return;
      setAsking(null);
      commit(asking.defect, asking.move, note);
    },
  };
}
