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

const savePdf = vi.hoisted(() => vi.fn<(name: string, props: unknown) => Promise<void>>());
vi.mock('../pdf/save', () => ({ savePdf }));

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
      within(summary).getByText(
        'Pass rate (current run): 86%. Run 12: 21 passed or failed; 1 blocked, 12 not run of 34.',
      ),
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
    expect(await screen.findByText('Showing the report for all time')).toHaveClass('sr-only');
    const all = screen.getByRole('table', { name: 'Test results by run' });
    expect(within(all).getAllByRole('row')).toHaveLength(6);
    expect(within(all).getByRole('row', { name: /Run 12/ })).toHaveTextContent('82%');
  });

  it('shows severity, AI suggestions and workload', async () => {
    visit(`${P}/reports?period=active`);

    const severity = await screen.findByRole('region', { name: 'Unclosed defects by severity' });
    expect(severity).toHaveTextContent('High3');
    expect(screen.getByRole('region', { name: 'AI suggestions' })).toHaveTextContent(
      /Accepted as is/,
    );
    expect(screen.getByRole('region', { name: 'Team workload' })).toHaveTextContent(
      'Batool HaniQA lead11 of 19 done',
    );
  });

  it('lists coverage with open defects first, and shows the rest in place', async () => {
    const { user } = visit(`${P}/reports`);

    const table = await screen.findByRole('table', { name: 'Requirement coverage' });
    const rows = () => within(table).getAllByRole('row').slice(1);
    expect(rows()).toHaveLength(4);
    const last = rows()[3] as HTMLElement;
    expect(last).toHaveTextContent(/^REQ-014Lock the account/);
    expect(
      within(last)
        .getAllByRole('cell')
        .map((cell) => cell.textContent.at(-1)),
    ).toEqual(['2', '5', '4', '1']);
    expect(within(last).getByRole('link')).toHaveAttribute('href', `${P}/requirements/REQ-014`);

    const more = screen.getByRole('button', { name: 'Show all 21 requirements' });
    await user.click(more);
    expect(rows()).toHaveLength(21);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'Show fewer' }));
    expect(rows()).toHaveLength(4);
  });

  it('starts report creation from the report page', async () => {
    visit(`${P}/reports`);

    expect(await screen.findByRole('button', { name: 'Create report' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download CSV' })).not.toBeInTheDocument();
  });

  it('downloads the report for the chosen period as a PDF', async () => {
    savePdf.mockResolvedValueOnce();
    const { user } = visit(`${P}/reports?period=all`);

    await user.click(await screen.findByRole('button', { name: 'Create report' }));
    const dialog = await screen.findByRole('dialog', { name: 'Create test summary report' });
    await user.type(within(dialog).getByLabelText('Release / version'), 'v2.4.1');
    await user.type(within(dialog).getByLabelText('Environment'), 'Staging');
    await user.type(within(dialog).getByLabelText('Prepared by'), 'QA team');
    await user.click(within(dialog).getByRole('button', { name: 'Download PDF' }));

    await waitFor(() => expect(savePdf).toHaveBeenCalledOnce());
    expect(savePdf).toHaveBeenCalledWith(
      'e-commerce-portal-v2-test-summary-report.pdf',
      expect.objectContaining({
        project: 'E-Commerce Portal v2',
        context: expect.objectContaining({
          release: 'v2.4.1',
          environment: 'Staging',
          period: 'All time',
          preparedBy: 'QA team',
        }) as unknown,
        report: expect.objectContaining({ period: 'all' }) as unknown,
      }),
    );
  });

  it('says so when the PDF can’t be made', async () => {
    savePdf.mockRejectedValueOnce(new Error('font failed'));
    const { user } = visit(`${P}/reports`);

    await user.click(await screen.findByRole('button', { name: 'Create report' }));
    const dialog = await screen.findByRole('dialog', { name: 'Create test summary report' });
    await user.type(within(dialog).getByLabelText('Release / version'), 'v2.4.1');
    await user.type(within(dialog).getByLabelText('Environment'), 'Staging');
    await user.type(within(dialog).getByLabelText('Prepared by'), 'QA team');
    await user.click(within(dialog).getByRole('button', { name: 'Download PDF' }));

    expect(await screen.findByText('That didn’t go through. Try again.')).toBeInTheDocument();
  });

  it('leaves people with no work out of Team workload', async () => {
    visit(`${P}/reports`);

    const team = await screen.findByRole('region', { name: 'Team workload' });
    expect(within(team).getAllByRole('listitem')).toHaveLength(4);
    expect(team).not.toHaveTextContent('Maria Ayman');
  });

  it('sends people without manage to their home', async () => {
    const { router } = visit(`${P}/reports`, 'batool-mahmoud');

    await waitFor(() => expect(router.state.location.pathname).not.toBe(`${P}/reports`));
  });
});
