import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatTiles } from './StatTiles';

describe('StatTiles', () => {
  it('reads each stat as one phrase', () => {
    render(
      <StatTiles
        stats={[
          { value: 9, label: 'Scenarios drafted' },
          { value: 19, of: 21, label: 'Requirements covered' },
          { value: 2, label: 'Need more detail', warn: true },
        ]}
      />,
    );

    expect(screen.getByText('9 Scenarios drafted')).toBeInTheDocument();
    expect(screen.getByText('19 of 21 Requirements covered')).toBeInTheDocument();
    expect(screen.getByText('2 Need more detail')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('puts the label first in one panel, with percentages, notes and empty values', () => {
    render(
      <StatTiles
        joined
        label="Summary"
        stats={[
          {
            value: 90,
            unit: '%',
            label: 'Scenario coverage',
            note: '19 of 21 approved requirements',
          },
          { value: null, unit: '%', label: 'Pass rate', note: 'No run yet' },
        ]}
      />,
    );

    expect(
      screen.getByText('Scenario coverage: 90%. 19 of 21 approved requirements.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Pass rate: none yet. No run yet.')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Summary' })).toBeInTheDocument();
  });
});
