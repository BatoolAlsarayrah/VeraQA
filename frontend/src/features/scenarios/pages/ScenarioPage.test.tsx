import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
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
const CLINIC = 'clinic-booking-app';

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('901px') || query.includes('1101px') || query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => vi.unstubAllGlobals());

function visit(path: string, project = ECOM) {
  setCurrentProject(project);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${project}/scenarios/${path}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const record = (id: string, project = ECOM) =>
  getDb().scenarios.find((entry) => entry.projectId === project && entry.id === id);

describe('ScenarioPage', () => {
  it('shows an approved scenario along the line to its runs and defects', async () => {
    visit('SC-007');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Lock on the 5th failed login in a row',
      }),
    ).toBeInTheDocument();
    const line = screen.getByRole('region', { name: 'Along the line' });
    expect(within(line).getByText('Failed at step 3 in Run 12')).toBeInTheDocument();
    expect(within(line).getByRole('link', { name: 'BUG-007' })).toBeInTheDocument();
    expect(
      screen.getByText(/^AI drafted it from REQ-014\. Batool Hani approved it on/),
    ).toBeInTheDocument();
    expect(screen.getByText('Approved. Failed at step 3 in Run 12.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Return to review' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve scenario' })).not.toBeInTheDocument();
  });

  it('approves, then opens the next scenario pending review', async () => {
    const router = visit('SC-009');

    await userEvent.click(await screen.findByRole('button', { name: 'Approve scenario' }));

    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/SC-004$/));
    await screen.findByRole('heading', { level: 1, name: record('SC-004')?.title });
    expect(screen.getByText('Now showing SC-004.')).toBeInTheDocument();
    expect(screen.getByText('SC-009 approved')).toBeInTheDocument();
    expect(record('SC-009')?.status).toBe('approved');
  });

  it('follows the filters of the list it came from to the next scenario', async () => {
    const other = record('SC-008');
    if (other) other.status = 'pending-review';
    const router = visit('SC-009?requirement=REQ-014&status=pending-review');

    await userEvent.click(await screen.findByRole('button', { name: 'Approve scenario' }));

    // SC-004 is pending too, but the list only showed REQ-014's scenarios.
    await waitFor(() =>
      expect(`${router.state.location.pathname}${router.state.location.search}`).toBe(
        `/projects/${ECOM}/scenarios/SC-008?requirement=REQ-014&status=pending-review`,
      ),
    );
    await screen.findByRole('heading', { level: 1, name: record('SC-008')?.title });
    expect(screen.getByText('Now showing SC-008.')).toBeInTheDocument();

    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(router.state.location.search).toBe('?requirement=REQ-014&status=pending-review&edit=');
  });

  it('rejects with a reason, then returns it to review', async () => {
    visit('SC-009');

    await userEvent.click(await screen.findByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog', { name: 'Reject SC-009' });
    await userEvent.type(
      within(dialog).getByRole('textbox', { name: 'Reason' }),
      'Belongs to REQ-015.',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Reject scenario' }));
    await screen.findByText('Now showing SC-004.');

    cleanup();
    visit('SC-009');
    const note = await screen.findByRole('region', { name: 'Rejected' });
    expect(note).toHaveTextContent('Reason: Belongs to REQ-015.');
    expect(note).toHaveTextContent(/Batool Hani rejected it on/);

    await userEvent.click(within(note).getByRole('button', { name: 'Return to review' }));

    expect(await screen.findByText('SC-009 is back in Pending review.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Approve scenario' })).toBeInTheDocument();
  });

  it('edits the text, test data and priority', async () => {
    const router = visit('SC-009');

    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(router.state.location.search).toBe('?edit=');
    const form = await screen.findByRole('form', { name: 'Edit SC-009' });
    await userEvent.type(within(form).getByRole('textbox', { name: /^Precondition/ }), 'An inbox.');
    await userEvent.selectOptions(
      within(form).getByRole('combobox', { name: 'Priority' }),
      'medium',
    );
    await userEvent.click(within(form).getByRole('button', { name: 'Add test data' }));
    await userEvent.click(within(form).getByRole('button', { name: 'Save changes' }));

    expect(
      await within(form).findByText('Name this value, or remove the row.'),
    ).toBeInTheDocument();
    await userEvent.type(within(form).getByRole('textbox', { name: 'Name of value 1' }), 'Email');
    await userEvent.type(within(form).getByRole('textbox', { name: 'Value 1' }), 'a@shop.com');
    await userEvent.click(within(form).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('SC-009 saved')).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Test data' })).toHaveTextContent(
      'Emaila@shop.com',
    );
    expect(record('SC-009')).toMatchObject({
      precondition: 'An inbox.',
      priority: 'medium',
      testData: [{ label: 'Email', value: 'a@shop.com' }],
    });
  });

  it('opens Edit on the test data when asked to add some', async () => {
    visit('SC-002?edit=test-data');

    const form = await screen.findByRole('form', { name: 'Edit SC-002' });
    const name = within(form).getByRole('textbox', { name: 'Name of value 1' });
    await waitFor(() => expect(name).toHaveFocus());
  });

  it('asks before discarding changes, and not when there are none', async () => {
    visit('SC-002?edit=test-data');

    const form = await screen.findByRole('form', { name: 'Edit SC-002' });
    await userEvent.click(within(form).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(form).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const again = await screen.findByRole('form', { name: 'Edit SC-002' });
    await userEvent.type(within(again).getByRole('textbox', { name: 'Title' }), ' twice');
    await userEvent.click(within(again).getByRole('button', { name: 'Cancel' }));
    const dialog = await screen.findByRole('dialog', { name: 'Discard your changes to SC-002?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }));
    expect(within(again).getByRole('textbox', { name: 'Title' })).toHaveValue(
      `${record('SC-002')?.title ?? ''} twice`,
    );

    await userEvent.click(within(again).getByRole('button', { name: 'Cancel' }));
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Discard' }),
    );
    await waitFor(() => expect(again).not.toBeInTheDocument());
    expect(record('SC-002')?.title).not.toMatch(/twice$/);
  });

  it('lets a QA engineer edit drafts only, with no decisions', async () => {
    visit('SC-006', CLINIC);

    expect(await screen.findByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve scenario' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.queryByRole('combobox', { name: 'Priority' })).not.toBeInTheDocument();
  });

  it('keeps an approved scenario read-only for a QA engineer', async () => {
    visit('SC-001', CLINIC);

    await screen.findByRole('region', { name: 'Along the line' });
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it('says when a scenario doesn’t exist', async () => {
    visit('SC-099');

    expect(await screen.findByText('SC-099 doesn’t exist')).toBeInTheDocument();
  });
});
