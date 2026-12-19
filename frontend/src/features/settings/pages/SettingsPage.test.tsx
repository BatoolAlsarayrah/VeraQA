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

const P = '/projects/library-system';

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

const details = () => screen.findByRole('region', { name: 'Details' });

describe('Project settings, Details', () => {
  it('shows the name, description and the fixed ID prefixes', async () => {
    visit(`${P}/settings`);
    const section = within(await details());

    expect(await section.findByLabelText('Project name')).toHaveValue('Library system');
    expect(section.getByLabelText(/Description/)).toHaveValue('Course project, solo workspace');
    expect(section.getByLabelText('ID prefixes')).toHaveValue('REQ, SC, TC, BUG');
    expect(section.getByLabelText('ID prefixes')).toHaveAttribute('readonly');
  });

  it('saves a new name and shows it in the sidebar', async () => {
    const { user } = visit(`${P}/settings`);
    const section = within(await details());
    const name = await section.findByLabelText('Project name');

    await user.clear(name);
    await user.type(name, 'Library catalogue');
    await user.click(section.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Project details saved')).toBeInTheDocument();
    expect(getDb().projects.find((project) => project.id === 'library-system')?.name).toBe(
      'Library catalogue',
    );
    await waitFor(() => expect(screen.getAllByText('Library catalogue').length).toBeGreaterThan(0));
  });

  it('asks for a name before saving', async () => {
    const { user } = visit(`${P}/settings`);
    const section = within(await details());

    await user.clear(await section.findByLabelText('Project name'));
    await user.click(section.getByRole('button', { name: 'Save changes' }));

    expect(await section.findByText('Give the project a name.')).toBeInTheDocument();
    expect(getDb().projects.find((project) => project.id === 'library-system')?.name).toBe(
      'Library system',
    );
  });

  it('asks before leaving with unsaved changes', async () => {
    const { user, router } = visit(`${P}/settings`);
    const section = within(await details());

    await user.type(await section.findByLabelText(/Description/), ' for the library');
    await user.click(screen.getAllByRole('link', { name: /Reports/ })[0]!);

    const dialog = await screen.findByRole('dialog', {
      name: 'Discard your changes to the project details?',
    });
    await user.click(within(dialog).getByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`${P}/reports`));
  });
});
