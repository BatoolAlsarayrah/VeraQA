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
});
