import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ListFilters } from './ListFilters';

function screenWidth(wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: wide && query.includes('901px'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => vi.unstubAllGlobals());

const status = {
  name: 'status',
  label: 'Status',
  any: 'Any status',
  value: 'approved',
  options: [
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
  ],
};

describe('ListFilters', () => {
  it('searches and picks in one row on wide screens', async () => {
    screenWidth(true);
    const onSearch = vi.fn();
    const onPick = vi.fn();
    render(
      <ListFilters
        noun="test case"
        search=""
        filters={[status]}
        shown={3}
        onSearch={onSearch}
        onPick={onPick}
      />,
    );

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search test cases' }), 'a');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'rejected');

    expect(onSearch).toHaveBeenCalledWith('a');
    expect(onPick).toHaveBeenCalledWith('status', 'rejected');
  });

  it('moves the picks into a sheet on phones', async () => {
    screenWidth(false);
    render(
      <ListFilters
        noun="test case"
        search=""
        filters={[status]}
        shown={3}
        onSearch={() => {}}
        onPick={() => {}}
      />,
    );

    expect(screen.queryByRole('combobox', { name: 'Status' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Filters (1)' }));

    const sheet = await screen.findByRole('dialog', { name: 'Filter test cases' });
    expect(within(sheet).getByRole('combobox', { name: 'Status' })).toHaveValue('approved');
    expect(within(sheet).getByRole('button', { name: 'Show 3 test cases' })).toBeInTheDocument();
  });

  it('keeps the picks in the row on phones when there is no search', () => {
    screenWidth(false);
    render(<ListFilters noun="change" filters={[status]} onPick={() => {}} />);

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('approved');
    expect(screen.queryByRole('button', { name: /Filters/ })).not.toBeInTheDocument();
  });
});
