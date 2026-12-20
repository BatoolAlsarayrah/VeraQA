import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useToast } from '@/components/ui/Toast';
import { counted, errorMessage, keepFilters, pause } from '@/lib';
import type { ReviewStatus } from '@/types';

type Item = { id: string; status: ReviewStatus };

type Options = {
  items: Item[];
  openId: string | null;
  noun: string;
  path?: (id: string | null) => string;
  returnToReview: (id: string) => Promise<unknown>;
  approveAll?: () => Promise<{ approved: string[] }>;
  markApproved?: (id: string) => void;
  refresh?: () => Promise<unknown>;
};

const STAGGER = 110;

type Carried = { notice?: string; focusId?: string } | null;

export function useReview({
  items,
  openId,
  noun,
  path,
  returnToReview,
  approveAll,
  markApproved,
  refresh,
}: Options) {
  const navigate = useNavigate();
  const location = useLocation();
  const { search } = location;
  // A detail page that isn't nested in its list remounts on the next item, so the notice and the
  // focus target travel with the navigation instead of living only in this hook's state.
  const carried = location.state as Carried;
  // Undo runs from a toast after later renders, so it reads the filters as they are then.
  const filters = useRef(search);
  useEffect(() => {
    filters.current = search;
  }, [search]);
  const toast = useToast();
  const [recent, setRecent] = useState<string[]>([]);
  const [focusId, setFocusId] = useState<string | null>(carried?.focusId ?? null);
  const [notice, setNotice] = useState(carried?.notice ?? '');
  const finished = `All ${noun}s are decided.`;

  function nextAfter(id: string, decided: string[] = []) {
    const at = items.findIndex((item) => item.id === id);
    const pending = items.filter(
      (item) => item.status === 'pending-review' && item.id !== id && !decided.includes(item.id),
    );
    return (pending.find((item) => items.indexOf(item) > at) ?? pending[0])?.id ?? null;
  }

  function open(id: string | null, message = '') {
    if (id) setFocusId(id);
    if (path) {
      void navigate(`${path(id)}${keepFilters(filters.current)}`, {
        state: { notice: message, focusId: id ?? undefined } satisfies Carried,
      });
    }
  }

  const showing = (id: string) => (path ? `Now showing ${id}.` : `${id} is next.`);

  function remember(ids: string[]) {
    setRecent((list) => [...ids, ...list.filter((entry) => !ids.includes(entry))]);
  }

  function forget(ids: string[]) {
    setRecent((list) => list.filter((entry) => !ids.includes(entry)));
  }

  async function undo(id: string) {
    try {
      await returnToReview(id);
      forget([id]);
      const message = `${id} is back in Pending review.`;
      setNotice(message);
      open(id, message);
    } catch (error) {
      toast(errorMessage(error));
    }
  }

  async function undoAll(ids: string[]) {
    try {
      await Promise.all(ids.map((id) => returnToReview(id)));
      forget(ids);
      setNotice(`${counted(ids.length, noun)} back in Pending review.`);
    } catch (error) {
      toast(errorMessage(error));
    }
    await refresh?.();
  }

  function decided({ id, status }: Item) {
    const next = nextAfter(id);
    const message = next ? showing(next) : finished;
    remember([id]);
    setNotice(message);
    toast(`${id} ${status === 'approved' ? 'approved' : 'rejected'}`, {
      undo: () => void undo(id),
    });
    open(next, message);
  }

  async function approveReady() {
    if (!approveAll) return;
    const { approved } = await approveAll();
    remember(approved);
    for (const id of approved) {
      markApproved?.(id);
      await pause(STAGGER);
    }
    void refresh?.();
    const moved = openId !== null && approved.includes(openId);
    const next = moved ? nextAfter(openId, approved) : null;
    const message = moved && !next ? finished : next ? showing(next) : '';
    setNotice(message);
    toast(`${counted(approved.length, noun)} approved`, {
      undo: () => void undoAll(approved),
    });
    if (moved) open(next, message);
  }

  return {
    recent,
    notice,
    focusId,
    focused: () => setFocusId(null),
    next: (id: string) => nextAfter(id),
    skip: (id: string) => open(nextAfter(id)),
    decided,
    approveReady,
  };
}
