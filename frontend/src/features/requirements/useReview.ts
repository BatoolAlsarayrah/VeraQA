import { useState } from 'react';
import { useNavigate } from 'react-router';

import { useToast } from '@/components/ui';
import { counted, errorMessage, paths } from '@/lib';
import type { Requirement, RequirementSummary } from '@/types';

import { approveAll, markApproved, refresh, returnToReview } from './api';
import { pause } from './pause';

const STAGGER = 110;

export function useReview(projectId: string, items: RequirementSummary[], openId: string | null) {
  const navigate = useNavigate();
  const toast = useToast();
  const [recent, setRecent] = useState<string[]>([]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  function nextAfter(id: string, decided: string[] = []) {
    const at = items.findIndex((item) => item.id === id);
    const pending = items.filter(
      (item) => item.status === 'pending-review' && item.id !== id && !decided.includes(item.id),
    );
    return (pending.find((item) => items.indexOf(item) > at) ?? pending[0])?.id ?? null;
  }

  function open(id: string | null) {
    if (id) setFocusId(id);
    void navigate(id ? paths.requirement(projectId, id) : paths.requirements(projectId));
  }

  function remember(ids: string[]) {
    setRecent((list) => [...ids, ...list.filter((entry) => !ids.includes(entry))]);
  }

  function forget(ids: string[]) {
    setRecent((list) => list.filter((entry) => !ids.includes(entry)));
  }

  async function undo(id: string) {
    try {
      await returnToReview(projectId, id);
      forget([id]);
      setNotice(`${id} is back in Pending review.`);
      open(id);
    } catch (error) {
      toast(errorMessage(error));
    }
  }

  async function undoAll(ids: string[]) {
    try {
      await Promise.all(ids.map((id) => returnToReview(projectId, id)));
      forget(ids);
      setNotice(`${counted(ids.length, 'requirement')} back in Pending review.`);
    } catch (error) {
      toast(errorMessage(error));
    }
    await refresh(projectId);
  }

  function decided({ id, status }: Requirement) {
    const next = nextAfter(id);
    remember([id]);
    setNotice(next ? `Now showing ${next}.` : 'All requirements are decided.');
    toast(`${id} ${status === 'approved' ? 'approved' : 'rejected'}`, {
      undo: () => void undo(id),
    });
    open(next);
  }

  async function approveReady() {
    const { approved } = await approveAll(projectId);
    remember(approved);
    for (const id of approved) {
      markApproved(projectId, id);
      await pause(STAGGER);
    }
    void refresh(projectId);
    const moved = openId !== null && approved.includes(openId);
    const next = moved ? nextAfter(openId, approved) : null;
    setNotice(
      moved && !next ? 'All requirements are decided.' : next ? `Now showing ${next}.` : '',
    );
    toast(`${counted(approved.length, 'requirement')} approved`, {
      undo: () => void undoAll(approved),
    });
    if (moved) open(next);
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
