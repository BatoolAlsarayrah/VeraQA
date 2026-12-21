import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';

mockServer();

const ECOM = 'e-commerce-portal-v2';
const P = `/projects/${ECOM}`;

function screenWidth(wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches:
      query.includes('reduce') || (wide && (query.includes('901px') || query.includes('1101px'))),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => screenWidth(true));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function visit(path: string, as = 'batool-hani') {
  getDb().signedIn = as;
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup() };
}

const at = (router: ReturnType<typeof visit>['router']) =>
  `${router.state.location.pathname}${router.state.location.search}`;

async function linkTo(href: string) {
  return waitFor(() => {
    const link = document.querySelector<HTMLElement>(`main a[href="${href}"]`);
    if (!link) throw new Error(`No link to ${href}`);
    return link;
  });
}

async function back(label: string, to: string) {
  const link = await screen.findByRole('link', { name: `Back to ${label}` });
  await waitFor(() => expect(link).toHaveAttribute('href', to));
  return link;
}

describe('Back links keep the list’s filters', () => {
  it('Defects board: back to the filtered board, and browser Back too', async () => {
    const { router, user } = visit(`${P}/defects?severity=high`);
    const id = getDb().defects.find(
      (entry) => entry.projectId === ECOM && entry.severity === 'high' && entry.status !== 'closed',
    )?.id;
    if (!id) throw new Error('No open high defect in the seed');

    await user.click(await linkTo(`${P}/defects/${id}`));
    await screen.findByRole('region', { name: 'Details' });
    await user.click(await back('Defects', `${P}/defects?severity=high`));

    await waitFor(() => expect(at(router)).toBe(`${P}/defects?severity=high`));
    expect(await screen.findByRole('combobox', { name: 'Severity' })).toHaveValue('high');

    await user.click(await linkTo(`${P}/defects/${id}`));
    await screen.findByRole('region', { name: 'Details' });
    await act(() => router.navigate(-1));
    expect(at(router)).toBe(`${P}/defects?severity=high`);
  });

  it('Your defects: back after Start fixing, as the developer', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    const severity = getDb().defects.find(
      (entry) => entry.projectId === ECOM && entry.id === 'BUG-003',
    )?.severity;
    const list = `${P}/defects?severity=${severity ?? ''}`;
    const { router } = visit(list, 'qays-kaled');

    await user.click(await linkTo(`${P}/defects/BUG-003`));
    await user.click(await screen.findByRole('button', { name: 'Start fixing again' }));
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    await user.click(await back('Your defects', list));

    await waitFor(() => expect(at(router)).toBe(list));
    expect(await screen.findByRole('combobox', { name: 'Severity' })).toHaveValue(severity);
  });

  it('Test runs: back to the run with its result tab and person, and Other runs keeps them', async () => {
    const run = `${P}/runs/12?result=failed&who=batool-mahmoud`;
    const { router, user } = visit(run);

    const tests = await screen.findByRole('region', { name: 'Tests in Run 12' });
    await user.click(
      within(tests).getAllByRole('link', { name: /^Open result TC-/ })[0] as HTMLElement,
    );
    await screen.findByRole('heading', { name: 'Steps' });
    await user.click(await back('Run 12', run));

    await waitFor(() => expect(at(router)).toBe(run));
    expect(await screen.findByRole('radio', { name: /^Failed or blocked/ })).toBeChecked();
    expect(screen.getByLabelText('Assigned to')).toHaveDisplayValue('Batool Mahmoud');

    const other = within(screen.getByLabelText('Other runs'))
      .getAllByRole('option')
      .find((option) => option.textContent.startsWith('Run 11'));
    if (other) await user.selectOptions(screen.getByLabelText('Other runs'), other);
    await waitFor(() => expect(router.state.location.pathname).toBe(`${P}/runs/11`));
    expect(router.state.location.search).toBe('?result=failed&who=batool-mahmoud');
  });

  it('Test scenarios: back after approving the opened scenario', async () => {
    const other = getDb().scenarios.find(
      (entry) => entry.projectId === ECOM && entry.id === 'SC-008',
    );
    if (other) other.status = 'pending-review';
    const list = `${P}/scenarios?requirement=REQ-014`;
    const { router, user } = visit(list);

    await user.click(await linkTo(`${P}/scenarios/SC-009?requirement=REQ-014`));
    await user.click(await screen.findByRole('button', { name: 'Approve scenario' }));
    await screen.findByText(/^SC-009 approved/);
    // Approving opens the next scenario the filtered list shows; back still goes to that list.
    await waitFor(() => expect(at(router)).toBe(`${P}/scenarios/SC-008?requirement=REQ-014`));
    await screen.findByRole('button', { name: 'Approve scenario' });
    await user.click(await back('Test scenarios', list));

    await waitFor(() => expect(at(router)).toBe(list));
    expect(await screen.findByRole('combobox', { name: 'Requirement' })).toHaveValue('REQ-014');
  });

  it('Test cases on a phone: back to the filtered list', async () => {
    screenWidth(false);
    const list = `${P}/test-cases?scenario=SC-007`;
    const { router, user } = visit(list);

    const cases = await screen.findByRole('navigation', { name: 'Test cases' });
    await user.click(within(cases).getByRole('link', { name: /TC-031/ }));
    await screen.findByRole('region', { name: 'TC-031' });
    const header = screen
      .getAllByRole('link', { name: 'Test cases' })
      .find((link) => link.parentElement?.tagName === 'HEADER');
    expect(header).toHaveAttribute('href', list);
    if (header) await user.click(header);

    await waitFor(() => expect(at(router)).toBe(list));
  });

  it('Requirements on a phone: back to the list on the tab it was on', async () => {
    screenWidth(false);
    const { router, user } = visit(`${P}/requirements`);

    await user.click(await screen.findByRole('tab', { name: /^All/ }));
    const rail = screen.getByRole('navigation', { name: 'Requirements' });
    await user.click(within(rail).getByRole('link', { name: /^REQ-003/ }));
    await screen.findByRole('region', { name: 'REQ-003' });
    const header = screen
      .getAllByRole('link', { name: 'Requirements' })
      .find((link) => link.parentElement?.tagName === 'HEADER');
    if (header) await user.click(header);

    await waitFor(() => expect(at(router)).toBe(`${P}/requirements`));
    expect(await screen.findByRole('tab', { name: /^All/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('Search: back to the search with its query', async () => {
    const list = '/search?q=BUG-007';
    const { router, user } = visit(list);

    await user.click(await screen.findByRole('link', { name: /BUG-007/ }));
    await screen.findByRole('region', { name: 'Details' });
    await user.click(await back('Search', list));

    await waitFor(() => expect(at(router)).toBe(list));
    expect(await within(screen.getByRole('main')).findByRole('searchbox')).toHaveValue('BUG-007');
  });

  it('Notifications: back to the Unread tab', async () => {
    const list = '/notifications?show=unread';
    const { router, user } = visit(list);

    const unread = await screen.findByRole('tabpanel');
    await user.click((await within(unread).findAllByRole('link'))[0] as HTMLElement);
    await waitFor(() => expect(router.state.location.pathname).not.toBe('/notifications'));
    await user.click(await back('Notifications', list));

    await waitFor(() => expect(at(router)).toBe(list));
    expect(await screen.findByRole('tab', { name: /^Unread/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('My work: back to My work from an item opened there', async () => {
    const { router, user } = visit(`${P}/my-work`, 'batool-mahmoud');

    const main = await screen.findByRole('main');
    const open = await within(main).findAllByRole('link', { name: /(TC|BUG|SC|REQ)-\d+$/ });
    await user.click(open[0] as HTMLElement);
    await waitFor(() => expect(router.state.location.pathname).not.toBe(`${P}/my-work`));
    const link = await screen.findByRole('link', { name: 'Back to My work' });
    expect(link).toHaveAttribute('href', `${P}/my-work`);
  });

  it('Traceability: back to the requirement it was showing', async () => {
    const list = `${P}/traceability?requirement=REQ-014`;
    const { router, user } = visit(list);

    const trace = await screen.findByRole('main');
    await user.click(await within(trace).findByRole('link', { name: /^Scenario SC-007/ }));
    await screen.findByText('Where it came from');
    await user.click(await back('Traceability', list));

    await waitFor(() => expect(at(router)).toBe(list));
  });

  it('Activity log: back to the filtered log', async () => {
    const list = `${P}/activity?person=qays-kaled`;
    const { router, user } = visit(list);

    await user.click(await screen.findByRole('link', { name: 'BUG-011' }));
    await screen.findByRole('heading', { level: 1, name: /BUG-011/ });
    await user.click(await back('Activity log', list));

    await waitFor(() => expect(at(router)).toBe(list));
  });
});
