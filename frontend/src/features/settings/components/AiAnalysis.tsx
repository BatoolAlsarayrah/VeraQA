import { Field, Select, Switch, useToast } from '@/components/ui';
import { errorMessage } from '@/lib';
import { Settings } from '@/types';

import { useSetting } from '../api';
import { checks, languages } from '../rules';

type Props = { projectId: string; settings: Settings };

export function AiAnalysis({ projectId, settings }: Props) {
  const save = useSetting(projectId);
  const toast = useToast();
  const failed = (error: unknown) => toast(errorMessage(error));

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col">
        {checks.map(({ key, label, description }) => (
          <li key={key} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            <Switch
              label={label}
              description={description}
              checked={settings.ai[key]}
              onChange={(event) => {
                const on = event.target.checked;
                save.mutate(
                  { ai: { [key]: on } },
                  {
                    onSuccess: () => toast(`${label} turned ${on ? 'on' : 'off'}`),
                    onError: failed,
                  },
                );
              }}
            />
          </li>
        ))}
      </ul>
      <Field
        label="Language of suggestions"
        help="New suggested rewrites and test steps use this language. To update an existing rewrite, choose Re-analyze on its requirement."
        className="tablet:max-w-64"
      >
        <Select
          value={settings.language}
          onChange={(event) => {
            const language = Settings.shape.language.parse(event.target.value);
            const name = languages.find((entry) => entry.value === language)?.label ?? '';
            save.mutate(
              { language },
              { onSuccess: () => toast(`Suggestions now in ${name}`), onError: failed },
            );
          }}
        >
          {languages.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
