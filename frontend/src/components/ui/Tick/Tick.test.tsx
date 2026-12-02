import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Tick } from './Tick';

describe('Tick', () => {
  it('animates a number only once it changes', () => {
    const { rerender } = render(<Tick value={5} />);
    expect(screen.getByText('5')).not.toHaveClass('animate-tick');

    rerender(<Tick value={4} />);
    expect(screen.getByText('4')).toHaveClass('animate-tick');
  });
});
