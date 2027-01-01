import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Icon } from '@/components/domain/Icon';

import type { Notice } from '../Menus/NotificationList';

type Popup = Pick<Notice, 'id' | 'actorName' | 'detail' | 'to'> & { count: number };

function playMessageChime() {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return;

  const context = new window.AudioContext();
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.onended = () => void context.close();

  void context.resume().then(() => {
    const start = context.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(660, start);
    oscillator.frequency.exponentialRampToValueAtTime(784, start + 0.12);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.12, start + 0.025);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.3);
  }).catch(() => void context.close());
}

export function IncomingMessageAlert({ notices, ready }: { notices: Notice[]; ready: boolean }) {
  const seen = useRef<Set<string> | null>(null);
  const timeout = useRef<number | undefined>(undefined);
  const [popup, setPopup] = useState<Popup | null>(null);
  const messageNotices = notices.filter(
    (notice) => notice.targetType === 'messages' || notice.targetType === 'direct-messages',
  );
  const visiblePopup = popup && messageNotices.some((notice) => notice.id === popup.id && notice.unread)
    ? popup
    : null;

  function dismiss() {
    window.clearTimeout(timeout.current);
    setPopup(null);
  }

  useEffect(() => {
    if (!ready) {
      seen.current = null;
      return;
    }

    const previous = seen.current;
    const current = new Set(messageNotices.map((notice) => notice.id));

    if (previous === null) {
      seen.current = current;
      return;
    }

    const fresh = messageNotices.filter((notice) => notice.unread && !previous.has(notice.id));
    const first = fresh[0];
    if (first) {
      window.clearTimeout(timeout.current);
      setPopup({
        id: first.id,
        actorName: first.actorName,
        detail: first.detail,
        to: first.to,
        count: fresh.length,
      });
      timeout.current = window.setTimeout(() => setPopup(null), 6_000);
      playMessageChime();
    }

    seen.current = current;
  }, [messageNotices, ready]);

  useEffect(() => () => window.clearTimeout(timeout.current), []);

  if (!visiblePopup) return null;

  const preview = visiblePopup.detail?.trim() || 'sent a new message';
  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-80 w-[min(23rem,calc(100vw-2rem))] animate-toast overflow-hidden rounded-panel border border-border bg-surface text-text shadow-pop"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <span className="flex items-center gap-2 text-label font-semibold">
          <span className="grid size-7 place-items-center rounded-full bg-primary-soft text-primary">
            <Icon name="chat" size={16} />
          </span>
          {visiblePopup.count > 1 ? `${visiblePopup.count} new messages` : 'New message'}
        </span>
        <button
          type="button"
          aria-label="Dismiss message notification"
          onClick={dismiss}
          className="grid size-8 cursor-pointer place-items-center rounded-control text-text-2 hover:bg-subtle hover:text-text"
        >
          <Icon name="x" size={16} />
        </button>
      </div>
      <Link
        to={visiblePopup.to}
        onClick={dismiss}
        className="block px-4 py-3 text-text no-underline hover:bg-subtle"
      >
        <span className="block text-body-sm font-semibold">{visiblePopup.actorName ?? 'A project member'}</span>
        <span className="mt-1 block text-body-sm text-text-2">
          {preview.slice(0, 110)}{preview.length > 110 ? '…' : ''}
        </span>
      </Link>
    </aside>
  );
}
