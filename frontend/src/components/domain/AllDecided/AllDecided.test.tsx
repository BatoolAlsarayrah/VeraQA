import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AllDecided } from './AllDecided';

describe('AllDecided', () => {
  it('names the section by its heading and shows the next step', () => {
    render(
      <AllDecided title="All 4 scenarios are decided" action={<a href="/next">Next step</a>}>
        3 approved, 1 rejected.
      </AllDecided>,
    );

    const section = screen.getByRole('region', { name: 'All 4 scenarios are decided' });
    expect(section).toHaveTextContent('3 approved, 1 rejected.');
    expect(screen.getByRole('link', { name: 'Next step' })).toBeInTheDocument();
  });
});
