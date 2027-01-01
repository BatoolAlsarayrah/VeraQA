import { useQuery } from '@tanstack/react-query';

import { Icon } from '@/components/domain/Icon';
import { Popover } from '@/components/ui/Popover';
import { directContactsQuery } from '@/features/messages/api';
import { MessagePicker } from '@/features/messages/components/MessagePicker';

import type { Notice } from './NotificationList';

export function MessagesMenu({ projectId, notices }: { projectId: string; notices: Notice[] }) {
  const contacts = useQuery(directContactsQuery(projectId));
  const unread =
    (contacts.data?.items.reduce((total, person) => total + person.unreadCount, 0) ?? 0) +
    notices.filter((notice) => notice.unread && notice.targetType === 'messages').length;

  return (
    <Popover
      label="Messages"
      align="end"
      className="w-88"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={unread ? `Messages, ${unread} unread` : 'Messages'}
          className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-sm text-text-2 transition-[background-color,color] duration-150 hover:bg-subtle hover:text-text"
        >
          <Icon name="chat" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-primary-fill px-1 py-0.5 text-micro font-semibold leading-none text-on-p ring-2 ring-surface"
            >
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </button>
      )}
    >
      <MessagePicker projectId={projectId} notices={notices} />
    </Popover>
  );
}
