import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GenerateProgress, type ProgressItem } from './GenerateProgress';

const item = (n: number, progress: ProgressItem['progress'], drafted = 0): ProgressItem => ({
  id: `REQ-0${String(10 + n)}`,
  title: `Requirement ${String(n)}`,
  progress,
  drafted,
});

function renderProgress(items: ProgressItem[]) {
  render(
    <GenerateProgress
      items={items}
      noun="requirement"
      finished="read"
      drafting="Drafting scenarios…"
      unit="scenario"
      empty="No scenarios"
      progress={0.4}
      startedAt={new Date().toISOString()}
    />,
  );
}

describe('GenerateProgress', () => {
  it('counts what is done and names the progress bar', () => {
    renderProgress([item(1, 'done', 2), item(2, 'running'), item(3, 'waiting')]);

    expect(screen.getByRole('progressbar', { name: '1 of 3 requirements read' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );
  });

  it('says what each row did, marks the current one and folds the rest', () => {
    renderProgress([
      ...[1, 2, 3, 4, 5].map((n) => item(n, 'done', n === 5 ? 0 : 1)),
      item(6, 'running'),
      ...[7, 8, 9, 10, 11, 12].map((n) => item(n, 'waiting')),
    ]);

    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      '+ 2 already read',
      'REQ-013Requirement 31 scenario',
      'REQ-014Requirement 41 scenario',
      'REQ-015Requirement 5No scenarios',
      'REQ-016Requirement 6Drafting scenarios…',
      'REQ-017Requirement 7Waiting',
      'REQ-018Requirement 8Waiting',
      'REQ-019Requirement 9Waiting',
      'REQ-020Requirement 10Waiting',
      '+ 2 more waiting',
    ]);
    expect(rows[4]).toHaveAttribute('aria-current', 'step');
  });
});
