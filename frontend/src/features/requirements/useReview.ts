import { useState } from 'react';
import { useNavigate } from 'react-router';

import { useToast } from '@/components/ui';
import { errorMessage, paths } from '@/lib';
import type { Requirement, RequirementSummary } from '@/types';

import { returnToReview } from './api';

export function useReview(projectId: string, items: RequirementSummary[], wide: boolean) {
  const navigate = useNavigate();
  const toast = useToast();
  const [recent, setRecent] = useState<string[]>([]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  function nextAfter(id: string) {
    const at = items.findIndex((item) => item.id === id);
    const pending = items.filter((item) => item.status === 'pending-review' && item.id !== id);
    return (pending.find((item) => items.indexOf(item) > at) ?? pending[0])?.id ?? null;
  }

  function open(id: string | null) {
    if (id) {
      setFocusId(id);
      void navigate(paths.requirement(projectId, id));
    } else if (!wide) {
      void navigate(paths.requirements(projectId));
    }
  }

  async function undo(id: string) {
    try {
      await returnToReview(projectId, id);
      setRecent((list) => list.filter((entry) => entry !== id));
      setNotice(`${id} is back in Pending review.`);
      open(id);
    } catch (error) {
      toast(errorMessage(error));
    }
  }

  function decided({ id, status }: Requirement) {
    const next = nextAfter(id);
    setRecent((list) => [id, ...list.filter((entry) => entry !== id)]);
    setNotice(next ? `Now showing ${next}.` : '');
    toast(`${id} ${status === 'approved' ? 'approved' : 'rejected'}`, {
      undo: () => void undo(id),
    });
    open(next);
  }

  return {
    recent,
    notice,
    focusId,
    focused: () => setFocusId(null),
    next: nextAfter,
    skip: (id: string) => open(nextAfter(id)),
    decided,
  };
}
