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
            <div className="flex items-start gap-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body-strong text-text">{label}</span>
                <span className="text-body-sm text-text-2">{description}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-pill border border-border bg-surface px-2.5 py-1 text-caption text-text-2">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none">
                  <rect x="3.25" y="7" width="9.5" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Always on
              </span>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
