import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { DraftGroups } from './DraftGroups';

const group = (id: string, count: number) => ({
  id,
  title: `Requirement ${id}`,
  to: `/r/${id}`,
  drafts: Array.from({ length: count }, (_, n) => ({
    id: `${id}-SC-${String(n)}`,
    title: `Scenario ${String(n)}`,
    to: `/s/${id}-${String(n)}`,
  })),
});

describe('DraftGroups', () => {
  it('groups drafts under their parent and shows the rest on request', async () => {
    render(
      <MemoryRouter>
        <DraftGroups
          label="Scenario drafts"
          unit="scenario"
          groups={[group('REQ-014', 4), group('REQ-011', 4)]}
        />
      </MemoryRouter>,
    );

    const drafts = screen.getByRole('region', { name: 'Scenario drafts' });
    const second = within(drafts).getByRole('group', { name: 'REQ-011 Requirement REQ-011' });
    expect(second).toHaveTextContent('4 scenarios');
    expect(within(second).getAllByRole('listitem')).toHaveLength(2);
    expect(within(drafts).getAllByText('AI draft')).toHaveLength(6);

    await userEvent.click(screen.getByRole('button', { name: 'Show 2 more scenarios' }));

    expect(within(drafts).getAllByText('AI draft')).toHaveLength(8);
    expect(screen.queryByRole('button', { name: /^Show/ })).not.toBeInTheDocument();
  });

  it('opens a draft in place when it has a preview', async () => {
    const first = group('SC-007', 2);
    render(
      <MemoryRouter>
        <DraftGroups
          label="Test case drafts"
          unit="test case"
          open="SC-007-SC-0"
          groups={[
            {
              ...first,
              drafts: first.drafts.map((draft) => ({
                ...draft,
                preview: <p>{`Steps of ${draft.id}`}</p>,
              })),
            },
          ]}
        />
      </MemoryRouter>,
    );

    const opened = screen.getByRole('button', { name: /^SC-007-SC-0/ });
    expect(opened).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Steps of SC-007-SC-0')).toBeVisible();
    expect(screen.queryByText('Steps of SC-007-SC-1')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^SC-007-SC-1/ }));
    expect(screen.getByText('Steps of SC-007-SC-1')).toBeVisible();
    await userEvent.click(opened);
    expect(opened).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Steps of SC-007-SC-0')).not.toBeInTheDocument();
  });
});
