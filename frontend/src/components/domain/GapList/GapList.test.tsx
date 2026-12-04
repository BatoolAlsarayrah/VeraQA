import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GapList } from './GapList';

describe('GapList', () => {
  it('lists each item with its reason and action under the heading', () => {
    render(
      <GapList
        title="2 requirements got no scenarios"
        lede="They’re too vague to test."
        gaps={[
          {
            id: 'REQ-021',
            title: 'Be easy to use',
            reason: 'Say what “easy” means.',
            action: <a href="/r21">Open</a>,
          },
          {
            id: 'REQ-022',
            title: 'Load reports fast',
            reason: 'Say how long “fast” is.',
            action: <a href="/r22">Open</a>,
          },
        ]}
      />,
    );

    const section = screen.getByRole('region', { name: '2 requirements got no scenarios' });
    const rows = within(section).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('REQ-021Be easy to useSay what “easy” means.Open');
    expect(within(rows[1] as HTMLElement).getByRole('link', { name: 'Open' })).toHaveAttribute(
      'href',
      '/r22',
    );
  });
});
