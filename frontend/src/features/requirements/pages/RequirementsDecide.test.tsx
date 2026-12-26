import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { getDb } from '@/mocks/db';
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
    initialEntries: [`/projects/e-commerce-portal-v2/requirements${id && `/${id}`}`],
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
  it('shows the picked requirement after an Undo, with no duplicate keys', async () => {
    const errors = vi.spyOn(console, 'error');
    const text = (id: string) =>
      getDb().requirements.find(
        (entry) => entry.projectId === 'e-commerce-portal-v2' && entry.id === id,
      )?.text ?? '';
    const { user } = visit('REQ-015');

    await user.click(
      await within(await panel('REQ-015')).findByRole('button', { name: 'Approve requirement' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(screen.getByRole('region', { name: 'REQ-015' })).toHaveFocus());

    for (const id of ['REQ-012', 'REQ-003']) {
      if (id === 'REQ-003') await user.click(screen.getByRole('tab', { name: /All/ }));
      const rail = screen.getByRole('navigation', { name: 'Requirements' });
      await user.click(within(rail).getByRole('link', { name: new RegExp(`^${id}`) }));
      const shown = await panel(id);
      await waitFor(() => expect(shown).toHaveTextContent(text(id)));
      expect(shown).not.toHaveTextContent(text('REQ-015'));
    }

    const keys = errors.mock.calls.filter(([message]) => String(message).includes('same key'));
    expect(keys).toEqual([]);
  });

  it('keeps the All tab through approve, Undo, Skip to and picking a row', async () => {
    const { user, router } = visit('REQ-015');
    const all = async () =>
      expect(await screen.findByRole('tab', { name: /^All/ })).toHaveAttribute(
        'aria-selected',
        'true',
      );

    await user.click(await screen.findByRole('tab', { name: /^All/ }));
    await user.click(
      await within(await panel('REQ-015')).findByRole('button', { name: 'Approve requirement' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toMatch(/REQ-018$/));
    await all();

    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/REQ-015$/));
    await all();

    await user.click(
      await within(await panel('REQ-015')).findByRole('button', { name: 'Skip to REQ-018' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toMatch(/REQ-018$/));
    await all();

    const rail = screen.getByRole('navigation', { name: 'Requirements' });
    await user.click(within(rail).getByRole('link', { name: /^REQ-003/ }));
    expect(await panel('REQ-003')).toBeInTheDocument();
    await all();
  });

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
    expect(within(region).getByLabelText('Edited text')).toHaveFocus();
    await user.click(within(region).getByRole('button', { name: 'Cancel' }));
    expect(within(region).getByRole('button', { name: 'Edit text' })).toHaveFocus();

    await user.click(within(region).getByRole('button', { name: 'Edit text' }));
    const field = within(region).getByLabelText('Edited text');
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
    expect(within(region).getByRole('button', { name: 'Edit title' })).toBeInTheDocument();
  });

  it('renames an approved requirement without reopening it or its scenarios', async () => {
    const { user } = visit('REQ-014');
    const region = await panel('REQ-014');
    const record = getDb().requirements.find((entry) => entry.id === 'REQ-014');
    const scenarios = getDb().scenarios.filter((entry) => entry.requirementId === 'REQ-014');
    if (!record) throw new Error('Expected seeded REQ-014');
    const previousScenarioStatuses = scenarios.map(({ id, status }) => [id, status]);
    const title = 'رفض الكميات خارج حدود الشراء';

    await user.click(await within(region).findByRole('button', { name: 'Edit title' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit title for REQ-014' });
    expect(dialog).toHaveTextContent('The requirement status and its scenarios stay the same.');
    await user.clear(within(dialog).getByLabelText('Title'));
    await user.type(within(dialog).getByLabelText('Title'), title);
    await user.click(within(dialog).getByRole('button', { name: 'Save title' }));

    expect(
      await screen.findByText('Title for REQ-014 saved. Approval and scenarios were kept.'),
    ).toBeInTheDocument();
    expect(record).toMatchObject({ title, status: 'approved' });
    expect(scenarios.map(({ id, status }) => [id, status])).toEqual(previousScenarioStatuses);
    expect(region).toHaveTextContent('Approved');
  });

  it('approves every requirement without findings at once, and undoes them together', async () => {
    const { user } = visit('');

    await user.click(await screen.findByRole('button', { name: 'Approve all without findings' }));
    const dialog = await screen.findByRole('dialog', { name: 'Approve 3 requirements?' });
    expect(dialog).toHaveTextContent(
      'These have no open AI findings. The other 2 stay pending review.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Approve 3' }));

    expect(await screen.findByText('3 requirements approved')).toBeInTheDocument();
    await waitFor(() => expect(rows('Pending review')).toEqual(['REQ-015', 'REQ-018']));
    expect(rows('Approved')).toEqual(expect.arrayContaining(['REQ-012', 'REQ-020', 'REQ-023']));
    await waitFor(() => expect(screen.getByRole('region', { name: 'REQ-015' })).toHaveFocus());
    expect(screen.queryByRole('button', { name: 'Approve all without findings' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Undo' }));

    await waitFor(() => expect(rows('Pending review')).toHaveLength(5));
    expect(screen.getByText('3 requirements back in Pending review.')).toBeInTheDocument();
  });

  it('says when every requirement is decided', async () => {
    for (const record of getDb().requirements) {
      if (record.projectId !== 'e-commerce-portal-v2' || record.status !== 'pending-review')
        continue;
      if (record.id === 'REQ-020') record.status = 'rejected';
      else if (record.id !== 'REQ-023') record.status = 'approved';
    }
    const { user, router } = visit('REQ-023');

    await user.click(
      await within(await panel('REQ-023')).findByRole('button', { name: 'Approve requirement' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'All 26 requirements are decided' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/projects/e-commerce-portal-v2/requirements');
    expect(
      screen.getByText('25 approved, 1 rejected. The approved ones are ready for test scenarios.'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: /^Generate scenarios for \d+ new requirements$/ }),
    ).toHaveLength(2);
  });
});
