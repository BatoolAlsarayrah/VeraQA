import { Icon } from '@/components/domain/Icon';
import { Popover } from '@/components/ui/Popover';

import { type Notice, NotificationList } from './NotificationList';

type Props = {
  notices: Notice[];
  onOpen?: ((id: string) => void) | undefined;
  activity?: string | undefined;
};

export function NotificationsMenu({ notices, onOpen, activity }: Props) {
  const unread = notices.filter((notice) => notice.unread).length;

  return (
    <Popover
      label="Notifications"
      align="end"
      className="w-90"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-sm text-text-2 transition-[background-color,color] duration-150 hover:bg-subtle hover:text-text"
        >
          <Icon name="bell" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-bad-fill px-1 py-0.5 text-micro font-semibold leading-none text-on-p ring-2 ring-surface"
            >
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </button>
      )}
    >
      <NotificationList notices={notices} onOpen={onOpen} activity={activity} />
    </Popover>
  );
}
