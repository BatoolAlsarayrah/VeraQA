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

describe('Reports', () => {
  it('sums the project up in one row of figures', async () => {
    visit(`${P}/reports`);

    const summary = await screen.findByRole('list', { name: 'Summary' });
    expect(
      within(summary).getByText('Requirements: 26. 21 approved, 5 pending review.'),
    ).toBeInTheDocument();
    expect(
      within(summary).getByText('Scenario coverage: 33%. 7 of 21 approved requirements.'),
    ).toBeInTheDocument();
    expect(
      within(summary).getByText('Pass rate: 82%. Run 12, 34 approved test cases.'),
    ).toBeInTheDocument();
    expect(within(summary).getByText('Open defects: 7. 1 critical, 3 high.')).toBeInTheDocument();
  });

  it('shows the runs for the chosen period, kept in the URL', async () => {
    const { router, user } = visit(`${P}/reports`);

    await screen.findByRole('table', { name: 'Test results by run' });
    expect(screen.getByRole('radio', { name: 'Last 30 days' })).toBeChecked();
    expect(screen.queryByRole('row', { name: /Run 9/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'All time' }));

    await waitFor(() => expect(router.state.location.search).toBe('?period=all'));
    await screen.findByRole('row', { name: /Run 9/ }, { timeout: 4000 });
    const all = screen.getByRole('table', { name: 'Test results by run' });
    expect(within(all).getAllByRole('row')).toHaveLength(6);
    expect(within(all).getByRole('row', { name: /Run 12/ })).toHaveTextContent('82%');
  });

  it('shows severity, AI suggestions and workload', async () => {
    visit(`${P}/reports?period=active`);

    const severity = await screen.findByRole('region', { name: 'Open defects by severity' });
    expect(within(severity).getAllByRole('listitem')[1]).toHaveTextContent('High3');
    expect(screen.getByRole('region', { name: 'AI suggestions' })).toHaveTextContent(
      /Accepted as is/,
    );
    expect(screen.getByRole('region', { name: 'Team workload' })).toHaveTextContent(
      'Batool HaniQA lead11 of 19 done',
    );
  });

  it('sends people without manage to their home', async () => {
    const { router } = visit(`${P}/reports`, 'batool-mahmoud');

    await waitFor(() => expect(router.state.location.pathname).not.toBe(`${P}/reports`));
  });
});
