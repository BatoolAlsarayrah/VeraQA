import { cn } from '@/lib';

export type Link = {
  label: string;
  state: string;
  mark: 'draft' | 'done' | 'stopped' | 'none';
};

type Props = {
  links: Link[];
  label: string;
  className?: string;
};

const marks: Record<Link['mark'], string> = {
  draft: 'border-2 border-ai bg-surface',
  done: 'border-2 border-primary bg-primary',
  stopped: 'border-4 border-bad bg-surface',
  none: 'border-2 border-border-2 bg-surface',
};

export function ChainStrip({ links, label, className }: Props) {
  return (
    <ol aria-label={label} className={cn('flex', className)}>
      {links.map((link, index) => (
        <li
          key={link.label}
          className={cn(
            'relative min-w-0 flex-1 basis-0 pt-5 pr-2',
            index === 0 && 'max-tablet:grow-[1.35]',
          )}
        >
          {index < links.length - 1 && (
            <span
              aria-hidden="true"
              className={cn(
                'absolute top-1.5 right-0 left-3.5 h-0.5 overflow-hidden',
                link.mark === 'draft' ? 'bg-ai-border' : 'bg-border',
              )}
            >
              <span
                className={cn(
                  'absolute inset-0 origin-left bg-primary transition-transform duration-620 ease-standard',
                  link.mark === 'done' ? 'scale-x-100' : 'scale-x-0',
                )}
              />
            </span>
          )}
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-0 left-0 size-3.5 rounded-full transition-colors duration-300',
              marks[link.mark],
            )}
          />
          <span className="block truncate text-label leading-4.5 text-text max-tablet:text-micro">
            {link.label}
          </span>
          <span className="block truncate text-caption text-text-3 max-tablet:sr-only">
            {link.state}
          </span>
        </li>
      ))}
    </ol>
  );
}
