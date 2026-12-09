import { Button } from '@/components/ui';
import { when } from '@/lib';
import type { RunTest } from '@/types';

type Props = {
  test: RunTest;
  editing: boolean;
  active: boolean;
  blocked: boolean;
  busy: boolean;
  size?: 'md' | 'lg';
  onSave: () => void;
  onLater: () => void;
  onAgain: () => void;
};

export function ResultActions(props: Props) {
  const { test, editing, active, blocked, busy, size = 'md', onSave, onLater, onAgain } = props;

  if (editing) {
    return (
      <>
        <Button type="submit" variant="primary" size={size} loading={busy} onClick={onSave}>
          Save result
        </Button>
        {blocked && (
          <Button type="submit" size={size} disabled={busy} onClick={onLater}>
            Run again later
          </Button>
        )}
      </>
    );
  }

  return (
    <>
      {test.recordedBy && test.recordedAt && (
        <p className="text-caption text-text-3">
          {`Recorded by ${test.recordedBy.name} · ${when(test.recordedAt)}`}
        </p>
      )}
      {active && (
        <Button onClick={onAgain}>{test.result === 'not-run' ? 'Run test' : 'Run again'}</Button>
      )}
    </>
  );
}
