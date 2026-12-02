import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { WhatAiDoes } from './WhatAiDoes';

describe('WhatAiDoes', () => {
  it('numbers the steps under its heading', () => {
    render(<WhatAiDoes steps={['Reads each requirement.', 'Drafts scenarios.']} />);

    const panel = screen.getByRole('region', { name: 'What the AI does' });
    expect(
      within(panel)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['1Reads each requirement.', '2Drafts scenarios.']);
  });
});
