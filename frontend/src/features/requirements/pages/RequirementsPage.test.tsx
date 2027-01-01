import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { mockServer } from '@/mocks/server';

mockServer();

function visit(path: string, { project = 'e-commerce-portal-v2', wide = true } = {}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: wide && query.includes('901px'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  setCurrentProject(project);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${project}/requirements${path}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup() };
}

const rail = () => screen.getByRole('navigation', { name: 'Requirements' });
const group = (name: string) => within(rail()).getByRole('region', { name });
const ids = (name: string) =>
  within(group(name))
    .queryAllByRole('link')
    .map((link) => link.textContent.slice(0, 7));

describe('Requirements review', () => {
  it('lists what’s pending review and opens the first one', async () => {
    visit('');

    expect(
      await screen.findByText(/^26 requirements\. \d+ AI findings still open\.$/),
    ).toBeVisible();
    expect(await screen.findByRole('region', { name: 'REQ-012' })).toBeInTheDocument();
    expect(ids('Pending review')).toEqual(['REQ-012', 'REQ-015', 'REQ-018', 'REQ-020', 'REQ-023']);
    expect(ids('Approved')).toEqual([]);
    expect(
      within(group('Approved')).getByRole('button', { name: /^Show all \d+ approved$/ }),
    ).toBeInTheDocument();
    expect(within(rail()).getByRole('link', { name: /REQ-012/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Add requirements' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^Generate scenarios for \d+ new requirements$/ }),
    ).toBeInTheDocument();
  });

  it('shows a requirement with its findings, highlights and suggested rewrite', async () => {
    visit('/REQ-015');

    const panel = await screen.findByRole('region', { name: 'REQ-015' });
    expect(await within(panel).findByText('Assigned to')).toBeInTheDocument();
    expect(within(panel).getByText('You')).toBeInTheDocument();
    expect(
      within(within(panel).getByRole('list', { name: 'Where REQ-015 is in the workflow' }))
        .getAllByRole('listitem')
        .map((item) => item.lastElementChild?.textContent),
    ).toEqual([
      'RequirementPending review',
      'ScenariosNot started',
      'Test casesNot started',
      'Test runsNot started',
      'DefectsNot started',
    ]);
    expect(within(panel).getByText('SRS_v2.pdf, Authentication, page 7')).toBeInTheDocument();
    expect(within(panel).getByText('86%')).toBeInTheDocument();
    expect(
      within(panel).getByText(/^Uploaded by Batool Hani .+\. Not edited\. Not approved yet\.$/),
    ).toBeInTheDocument();
    expect([...panel.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual([
      'reset their password finding 1',
      'at any time finding 2,3',
    ]);
    expect(within(panel).getByRole('region', { name: 'What the AI flagged' })).toHaveTextContent(
      'Possible contradiction',
    );
    expect(within(panel).getByRole('link', { name: 'Open REQ-014' })).toHaveAttribute(
      'href',
      '/projects/e-commerce-portal-v2/requirements/REQ-014',
    );
    expect(panel.querySelector('del')).toHaveTextContent('at any time.');
    expect(panel.querySelector('ins')).toHaveTextContent(/through an emailed link/);
    expect(within(panel).queryByText(/Waiting for/)).not.toBeInTheDocument();
  });

  it('opens a requirement from the list and keeps the tab', async () => {
    const { user, router } = visit('');

    await user.click(await screen.findByRole('tab', { name: /^All/ }));
    await user.click(within(group('Approved')).getByRole('link', { name: /REQ-014/ }));

    expect(router.state.location.pathname).toBe(
      '/projects/e-commerce-portal-v2/requirements/REQ-014',
    );
    expect(await screen.findByRole('region', { name: 'REQ-014' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^All/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows a decided requirement with what’s built on it', async () => {
    visit('/REQ-014');

    const panel = await screen.findByRole('region', { name: 'REQ-014' });
    expect(
      await within(panel).findByRole('region', { name: 'Scenarios built on it' }),
    ).toHaveTextContent('SC-007');
    expect(within(panel).getByText(/^Decided by /)).toBeInTheDocument();
  });

  it('keeps review actions limited to a QA engineer’s assigned requirements', async () => {
    visit('/REQ-011', { project: 'clinic-booking-app' });

    const panel = await screen.findByRole('region', { name: 'REQ-011' });
    expect(
      await within(panel).findByText('Waiting for a project member with approval access to decide.'),
    ).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /^Approve/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Add requirements' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Generate scenarios/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Approve all/ })).not.toBeInTheDocument();
  });

  it('says when a requirement doesn’t exist', async () => {
    visit('/REQ-099');

    expect(await screen.findByText('REQ-099 doesn’t exist')).toBeInTheDocument();
  });

  it('shows the list, then the detail, on a phone', async () => {
    const { user, router } = visit('', { wide: false });

    await user.click(
      await within(await screen.findByRole('navigation', { name: 'Requirements' })).findByRole(
        'link',
        { name: /REQ-015/ },
      ),
    );

    expect(router.state.location.pathname).toMatch(/REQ-015$/);
    expect(await screen.findByRole('region', { name: 'REQ-015' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Requirements' })).not.toBeInTheDocument();
  });
});
