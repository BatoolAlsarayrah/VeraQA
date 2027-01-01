import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';

mockServer();

const P = '/projects/e-commerce-portal-v2';

function visit(path: string, as = 'batool-hani') {
  getDb().signedIn = as;
  setCurrentProject(path.split('/')[2] ?? '');
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup() };
}

const entries = () => within(screen.getByRole('main')).getAllByRole('listitem');

const rows = (day: string) =>
  within(screen.getByRole('region', { name: day }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

describe('Activity log', () => {
  it('groups changes by day, newest first, with links to the items', async () => {
    visit(`${P}/activity`);

    const today = await screen.findByRole('region', { name: 'Today' });
    expect(rows('Today')[0]).toMatch(/Qays Kaled marked BUG-007 as fixed$/);
    expect(rows('Today')).toContainEqual(
      expect.stringMatching(/AI analysis flagged 8 issues in SRS_v2\.pdf$/),
    );
    expect(screen.getByRole('region', { name: 'Yesterday' })).toBeInTheDocument();
    expect(within(today).getAllByRole('link', { name: 'BUG-007' })[0]).toHaveAttribute(
      'href',
      `${P}/defects/BUG-007`,
    );
    expect(within(today).getAllByRole('link', { name: 'SRS_v2.pdf' })[0]).toHaveAttribute(
      'href',
      `${P}/requirements`,
    );
    expect(entries().map((row) => row.textContent)).toContainEqual(
      expect.stringMatching(/AI analysis drafted 3 scenarios for REQ-014$/),
    );
  });

  it('filters by person and type, kept in the URL', async () => {
    const { router, user } = visit(`${P}/activity`);

    await user.selectOptions(
      await screen.findByRole('combobox', { name: 'Person' }),
      'AI analysis',
    );
    await waitFor(() => expect(router.state.location.search).toBe('?person=ai'));
    const status = () =>
      within(screen.getByRole('main'))
        .getAllByRole('status')
        .find((each) => each.tagName === 'P');
    await waitFor(() => {
      const filteredEntries = entries();
      expect(filteredEntries.length).toBeGreaterThan(0);
      expect(filteredEntries.every((row) => row.textContent.includes('AI analysis'))).toBe(true);
    });
    await waitFor(() => expect(status()).toHaveTextContent(/\d+ changes? match/));
    expect(entries().every((row) => row.textContent.includes('AI analysis'))).toBe(true);
    expect(status()).toHaveTextContent(`${String(entries().length)} changes match`);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'Blocked tests');
    await waitFor(() => expect(status()).toHaveTextContent('No changes match'));
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(screen.getByRole('heading', { name: 'Activity log', level: 1 })).toHaveFocus();
    expect(await screen.findByRole('region', { name: 'Today' })).toBeInTheDocument();
    expect(status()).toBeEmptyDOMElement();
  });

  it('loads older activity a page at a time', async () => {
    const db = getDb();
    const sample = db.activity.find((entry) => entry.projectId === 'e-commerce-portal-v2');
    if (!sample) throw new Error('No seeded activity');
    for (let index = 0; index < 40; index += 1) {
      db.activity.push({
        ...sample,
        id: `act-old-${String(index)}`,
        at: '2026-01-05T09:00:00.000Z',
      });
    }
    const { user } = visit(`${P}/activity`);

    await screen.findByRole('region', { name: 'Today' });
    expect(entries()).toHaveLength(50);
    await user.click(screen.getByRole('button', { name: 'Show older activity' }));

    await waitFor(() => expect(entries()).toHaveLength(62));
    expect(screen.queryByRole('button', { name: 'Show older activity' })).not.toBeInTheDocument();
    expect(entries()[50]).toHaveFocus();
  });

  it('sends people without manage to their home', async () => {
    const { router } = visit(`${P}/activity`, 'batool-mahmoud');

    await waitFor(() => expect(router.state.location.pathname).not.toBe(`${P}/activity`));
  });
});
