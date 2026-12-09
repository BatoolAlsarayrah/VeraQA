import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib';

export type Link = {
  label: string;
  state: string;
  mark: 'draft' | 'done' | 'stopped' | 'failed' | 'blocked' | 'none';
  id?: boolean;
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
  failed: 'border-2 border-bad-fill bg-bad-fill',
  blocked: 'border-2 border-warn-fill bg-warn-fill',
  none: 'border-2 border-border-2 bg-surface',
};

export function ChainStrip({ links, label, className }: Props) {
  const found = links.findIndex((link) => link.mark !== 'done');
  const current = found === -1 ? links.length - 1 : found;

  return (
    <div className={cn('@container', className)}>
      <ol aria-label={label} className="flex">
        {links.map((link, index) => {
          const now = index === current;
          const dot = (
            <span
              aria-hidden="true"
              className={cn(
                'block size-3.5 rounded-full transition-colors duration-300',
                marks[link.mark],
              )}
            />
          );
          return (
            <li
              key={link.label}
              aria-current={now ? 'step' : undefined}
              className={cn(
                'relative min-w-0 flex-1 basis-0 pr-2',
                now && '@max-[34rem]:grow-[2.5]',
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
              <span className="relative flex">
                {now ? dot : <Tooltip label={`${link.label}: ${link.state}`}>{dot}</Tooltip>}
              </span>
              <span className={cn('mt-1.5 block', !now && '@max-[34rem]:sr-only')}>
                <span
                  className={cn('block leading-4.5 text-text', link.id ? 'text-id' : 'text-label')}
                >
                  {link.label}
                </span>
                <span className="block text-caption text-text-3">{link.state}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
