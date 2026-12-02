import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { mockServer } from '@/mocks/server';

mockServer();

function visit(id: string) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('901px') || query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  setCurrentProject('e-commerce-portal-v2');
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/e-commerce-portal-v2/requirements/${id}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup() };
}

const panel = (id: string) => screen.findByRole('region', { name: id });
const rows = (group: string) =>
  within(
    within(screen.getByRole('navigation', { name: 'Requirements' })).getByRole('region', {
      name: group,
    }),
  )
    .queryAllByRole('link')
    .map((link) => link.textContent.slice(0, 7));

describe('Deciding on requirements', () => {
  it('approves, opens the next one and undoes the approval', async () => {
    const { user, router } = visit('REQ-015');

    await user.click(
      await within(await panel('REQ-015')).findByRole('button', { name: 'Approve requirement' }),
    );

    await waitFor(() => expect(screen.getByRole('region', { name: 'REQ-018' })).toHaveFocus());
    expect(router.state.location.pathname).toMatch(/REQ-018$/);
    expect(screen.getByText('Now showing REQ-018.')).toBeInTheDocument();
    expect(rows('Approved')).toEqual(['REQ-015']);
    expect(rows('Pending review')).not.toContain('REQ-015');

    await user.click(await screen.findByRole('button', { name: 'Undo' }));

    await waitFor(() => expect(screen.getByRole('region', { name: 'REQ-015' })).toHaveFocus());
    expect(await screen.findByText('REQ-015 is back in Pending review.')).toBeInTheDocument();
    expect(rows('Pending review')).toContain('REQ-015');
  });

  it('asks for a reason before rejecting', async () => {
    const { user } = visit('REQ-020');

    await user.click(await within(await panel('REQ-020')).findByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reject REQ-020' });
    await user.click(within(dialog).getByRole('button', { name: 'Reject requirement' }));
    expect(await within(dialog).findByText('Write a reason before you continue.')).toBeVisible();

    await user.type(within(dialog).getByLabelText('Reason'), 'Duplicate of REQ-017.');
    await user.click(within(dialog).getByRole('button', { name: 'Reject requirement' }));

    expect(await screen.findByText('REQ-020 rejected')).toBeInTheDocument();
    expect(await panel('REQ-023')).toBeInTheDocument();
    expect(rows('Rejected')).toEqual(['REQ-020']);
  });

  it('skips to the next pending requirement without deciding', async () => {
    const { user, router } = visit('REQ-012');

    await user.click(
      await within(await panel('REQ-012')).findByRole('button', { name: /^Skip to/ }),
    );

    expect(router.state.location.pathname).toMatch(/REQ-015$/);
    expect(rows('Pending review')).toContain('REQ-012');
  });

  it('accepts the suggested rewrite as edited', async () => {
    const { user } = visit('REQ-018');
    const region = await panel('REQ-018');

    await user.click(await within(region).findByRole('button', { name: 'Edit text' }));
    const field = within(region).getByLabelText('Edited text');
    expect(field).toHaveFocus();
    await user.clear(field);
    await user.type(field, 'The cart shall update within 2 seconds when an item is added.');
    await user.click(within(region).getByRole('button', { name: 'Accept edited text' }));

    expect(
      await within(region).findByText('· accepted, still needs your approval'),
    ).toBeInTheDocument();
    expect(region).toHaveTextContent(
      'The cart shall update within 2 seconds when an item is added.',
    );
    expect(within(region).getByText(/quickly when an item is added/)).toBeInTheDocument();
  });

  it('sets the priority, resolves a finding and sends it for re-analysis', async () => {
    const { user } = visit('REQ-015');
    const region = await panel('REQ-015');

    await user.selectOptions(await within(region).findByLabelText('Priority of REQ-015'), 'high');
    expect(within(region).getByLabelText('Priority of REQ-015')).toHaveValue('high');

    await user.click(within(region).getByRole('button', { name: 'Resolve finding 1' }));
    expect(await within(region).findAllByText('· Resolved')).toHaveLength(1);

    await user.click(within(region).getByRole('button', { name: 'Re-analyze' }));
    expect(
      await screen.findByText('REQ-015 sent for re-analysis. The original text isn’t changed.'),
    ).toBeInTheDocument();
  });

  it('edits a requirement', async () => {
    const { user } = visit('REQ-012');

    await user.click(await within(await panel('REQ-012')).findByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit REQ-012' });
    await user.clear(within(dialog).getByLabelText('Title'));
    await user.type(within(dialog).getByLabelText('Title'), 'Hash stored passwords');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Changes to REQ-012 saved.')).toBeInTheDocument();
    expect(
      within(screen.getByRole('navigation', { name: 'Requirements' })).getByRole('link', {
        name: /REQ-012/,
      }),
    ).toHaveTextContent('Hash stored passwords');
  });

  it('keeps an approved requirement locked while scenarios are built on it', async () => {
    visit('REQ-014');
    const region = await panel('REQ-014');

    expect(await within(region).findByText(/^Decided by /)).toBeInTheDocument();
    expect(within(region).queryByRole('button', { name: 'Return to review' })).toBeNull();
    expect(within(region).queryByRole('button', { name: 'Edit' })).toBeNull();
  });
});
