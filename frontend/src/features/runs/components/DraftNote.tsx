import { Button } from '@/components/ui';

type Props = {
  onClear: () => void;
};

export function DraftNote({ onClear }: Props) {
  return (
    <div className="flex animate-settle flex-wrap items-center gap-x-4 gap-y-2 rounded-panel border border-sel-border bg-sel px-4 py-3 transition-theme tablet:px-6">
      <p className="min-w-0 flex-1 basis-60 text-body-sm text-text">
        <span className="font-semibold">Unsaved results.</span> Your step results from earlier are
        back. Save them, or clear them to start over.
      </p>
      <Button size="sm" onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}
