import { useToast } from '@/components/ui';
import { type Theme, useTheme } from '@/hooks';
import { cn } from '@/lib';

import { Miniature } from './Miniature';

const choices: { theme: Theme; label: string }[] = [
  { theme: 'light', label: 'Light' },
  { theme: 'dark', label: 'Dark' },
];

export function Appearance() {
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  return (
    <fieldset className="flex flex-wrap gap-3">
      <legend className="sr-only">Theme</legend>
      {choices.map((choice) => (
        <label
          key={choice.theme}
          className={cn(
            'flex cursor-pointer flex-col gap-2 rounded-control p-2.5 transition-theme has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
            theme === choice.theme
              ? 'ring-2 ring-primary ring-inset'
              : 'ring-1 ring-border-2 ring-inset',
          )}
        >
          <input
            type="radio"
            name="theme"
            value={choice.theme}
            checked={theme === choice.theme}
            onChange={() => {
              setTheme(choice.theme);
              toast(`Theme set to ${choice.theme}`);
            }}
            className="sr-only"
          />
          <Miniature theme={choice.theme} />
          <span className="text-body-sm font-medium text-text">{choice.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
