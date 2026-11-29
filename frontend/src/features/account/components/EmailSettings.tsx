import { useQuery } from '@tanstack/react-query';

import { Skeleton, Switch, useToast } from '@/components/ui';
import { useSession } from '@/hooks';

import { settingsQuery, useEmailSetting } from '../api';
import { optionsFor } from '../emails';

export function EmailSettings() {
  const { memberships } = useSession();
  const settings = useQuery(settingsQuery);
  const save = useEmailSetting();
  const toast = useToast();

  if (settings.isPending) return <Skeleton lines={3} />;
  if (settings.isError) {
    return <p className="text-text-2">Your email settings couldn’t load. Try again later.</p>;
  }

  return (
    <ul className="flex flex-col">
      {optionsFor(memberships).map((option) => (
        <li key={option.key} className="border-t border-border py-2.5 first:border-t-0 first:pt-0">
          <Switch
            label={option.label}
            description={option.detail}
            checked={settings.data.email[option.key] ?? false}
            onChange={(event) =>
              save.mutate(
                { key: option.key, on: event.target.checked },
                { onError: () => toast('That setting didn’t save. Try again.') },
              )
            }
          />
        </li>
      ))}
    </ul>
  );
}
