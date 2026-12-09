import { useEffect, useRef, useState } from 'react';

import { useToast } from '@/components/ui';
import { errorMessage, type Held, hold } from '@/lib';
import type { DefectStatus, DefectSummary, Person } from '@/types';

import { act, assign as reassign } from './api';
import { type Change, heldKey, place } from './held';
import { ask, done, type Move } from './moves';
import { label } from './words';

type Asking = { defect: DefectSummary; move: Move };

type Plan = {
  change: Change;
  run: () => Promise<unknown>;
  text: string;
  undone: string;
};

// onFailed may take a failure over, for one the page answers better than with a message in place.
export function useMove(
  projectId: string,
  onMoved: (id: string, status: DefectStatus) => void,
  onFailed?: (defect: DefectSummary, failure: unknown) => boolean,
) {
  const toast = useToast();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const live = useRef(new Set<Held<unknown>>());
  const open = useRef(true);

  // Leaving the page sends whatever is still held, and the toast goes with it.
  useEffect(() => {
    const held = live.current;
    open.current = true;
    return () => {
      open.current = false;
      for (const each of held) each.flush();
    };
  }, []);

  function commit(defect: DefectSummary, { change, run, text, undone }: Plan) {
    setError(null);
    const release = place(projectId, defect.id, change);
    let close: () => void = () => undefined;
    let settled = false;

    const failed = (failure: unknown) => {
      release();
      if (open.current && onFailed?.(defect, failure)) return;
      setError(errorMessage(failure));
    };
    const settle = (sending: Promise<unknown>) => {
      if (settled) return;
      settled = true;
      sending.then(release, failed).finally(() => live.current.delete(held));
    };
    const held: Held<unknown> = hold(heldKey(projectId, defect.id), run, (sending) => {
      close();
      settle(sending);
    });
    live.current.add(held);

    close = toast(text, {
      undo: () => {
        if (!held.cancel()) return;
        live.current.delete(held);
        release();
        setNotice(undone);
        onMoved(defect.id, defect.status);
      },
      onClose: () => settle(held.send()),
    });
    onMoved(defect.id, change.status ?? defect.status);
  }

  function moved(defect: DefectSummary, move: Move, note: string | null) {
    commit(defect, {
      change: { status: move.to },
      run: () => act(projectId, defect.id, move.action, note),
      text: done(move, defect.id),
      undone: `Undone. ${defect.id} is back in ${label(defect.status)}.`,
    });
  }

  function start(defect: DefectSummary, move: Move) {
    if (ask(move, defect)) setAsking({ defect, move });
    else moved(defect, move, null);
  }

  function assign(defect: DefectSummary, to: Person) {
    if (to.id === defect.assignee.id) return;
    commit(defect, {
      change: { assignee: to },
      run: () => reassign(projectId, defect.id, to.id),
      text: `${defect.id} assigned to ${to.name}`,
      undone: `Undone. ${defect.id} is assigned to ${defect.assignee.name} again.`,
    });
  }

  return {
    start,
    assign,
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
      moved(asking.defect, asking.move, note);
    },
  };
}
