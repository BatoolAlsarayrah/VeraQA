import { cn } from '@/lib';

export type Part = { label: string; value: number; color: string };

type Props = { parts: Part[]; className?: string };

export function Stack({ parts, className }: Props) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);

  return (
    <span aria-hidden="true" className={cn('flex gap-0.5 overflow-hidden', className)}>
      {parts
        .filter((part) => part.value > 0)
        .map((part) => (
          <span
            key={part.label}
            className={cn('block min-w-0.5', part.color)}
            style={{ width: `${String((part.value / total) * 100)}%` }}
          />
        ))}
    </span>
  );
}

export function Legend({ parts }: { parts: Pick<Part, 'label' | 'color'>[] }) {
  return (
    <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-text-2">
      {parts.map((part) => (
        <li key={part.label} className="flex items-center gap-1.5">
          <span className={cn('size-2 rounded-full', part.color)} />
          {part.label}
        </li>
      ))}
    </ul>
  );
}
