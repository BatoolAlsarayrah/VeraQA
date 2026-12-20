import { Switch, useToast } from '@/components/ui';
import { errorMessage } from '@/lib';
import type { Settings } from '@/types';

import { useSetting } from '../api';
import { rules } from '../rules';

type Props = { projectId: string; settings: Settings };

export function ReviewRules({ projectId, settings }: Props) {
  const save = useSetting(projectId);
  const toast = useToast();

  return (
    <ul className="flex flex-col">
      {rules.map(({ key, label, description }) => (
        <li key={label} className="border-t border-border py-3 first:border-t-0 first:pt-0">
          {key ? (
            <Switch
              label={label}
              description={description}
              checked={settings.rules[key]}
              onChange={(event) => {
                const on = event.target.checked;
                save.mutate(
                  { rules: { [key]: on } },
                  {
                    onSuccess: () => toast(`${label} turned ${on ? 'on' : 'off'}`),
                    onError: (error) => toast(errorMessage(error)),
                  },
                );
              }}
            />
          ) : (
            <Switch label={label} description={description} locked />
          )}
        </li>
      ))}
    </ul>
  );
}
