import type { Theme } from '@/hooks';

// Each miniature carries its own data-theme, so the dark one stays dark on a light page.
export function Miniature({ theme }: { theme: Theme }) {
  return (
    <span
      data-theme={theme}
      aria-hidden="true"
      className="grid h-21 w-37 grid-cols-[1.25rem_minmax(0,1fr)] overflow-hidden rounded-inner bg-bg"
    >
      <span className="flex flex-col gap-1 bg-rail p-1.5">
        <span className="h-1 rounded-full bg-rail-3" />
        <span className="h-1 rounded-full bg-rail-3" />
      </span>
      <span className="flex flex-col gap-1.5 p-2">
        <span className="h-1.5 w-1/2 rounded-full bg-text-3" />
        <span className="flex-1 rounded-inner border border-border bg-surface" />
        <span className="flex-1 rounded-inner border border-border bg-surface" />
      </span>
    </span>
  );
}
