import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ChainStrip } from './ChainStrip';

describe('ChainStrip', () => {
  it('names each link with its state, in order', () => {
    render(
      <ChainStrip
        label="Chain for REQ-015"
        links={[
          { label: 'Requirement', state: 'Pending review', mark: 'draft' },
          { label: 'Scenarios', state: 'Not started', mark: 'none' },
        ]}
      />,
    );

    const chain = screen.getByRole('list', { name: 'Chain for REQ-015' });
    expect(
      within(chain)
        .getAllByRole('listitem')
        .map((item) => item.lastElementChild?.textContent),
    ).toEqual(['RequirementPending review', 'ScenariosNot started']);
  });

  it('marks the first link that isn’t done as the current step', () => {
    render(
      <ChainStrip
        label="Chain for REQ-014"
        links={[
          { label: 'Requirement', state: 'Approved', mark: 'done' },
          { label: 'Scenarios', state: '2 approved', mark: 'done' },
          { label: 'Test cases', state: 'Not started', mark: 'none' },
        ]}
      />,
    );

    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent(
      'Test casesNot started',
    );
  });
});
