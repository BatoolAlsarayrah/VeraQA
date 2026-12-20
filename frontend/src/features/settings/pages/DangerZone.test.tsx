import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { getDb } from '@/mocks/db';
import { mockServer, server } from '@/mocks/server';

mockServer();

const ECOM = 'e-commerce-portal-v2';
const LIB = 'library-system';

function visit(projectId: string, as = 'batool-hani') {
  getDb().signedIn = as;
  setCurrentProject(projectId);
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${projectId}/settings`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup() };
}

const dangerZone = () => screen.findByRole('region', { name: 'Danger zone' });

function refuse(method: 'post' | 'delete', path: string, error: object, status = 409) {
  server.use(
    http[method](`*/api/projects/:projectId${path}`, () =>
      HttpResponse.json({ error }, { status }),
    ),
  );
}

describe('Project settings, Danger zone', () => {
  it('is only shown to the project manager', async () => {
    visit(ECOM);

    expect(await screen.findByRole('region', { name: 'Details' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Danger zone' })).not.toBeInTheDocument();
  });

  it('hands the project to another member and keeps the old manager on as QA lead', async () => {
    getDb().invitations.push({
      id: 'inv-ecom',
      projectId: ECOM,
      email: 'sara.ali@shop-team.com',
      role: 'qa-engineer',
      invitedBy: 'maria-ayman',
      at: new Date().toISOString(),
    });
    const { user } = visit(ECOM, 'maria-ayman');
    const zone = within(await dangerZone());
    const picker = await zone.findByRole('combobox', { name: 'New project manager' });

    expect(
      within(picker)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Batool Hani', 'Batool Mahmoud', 'Qays Kaled', 'Lina Saeed']);

    await user.selectOptions(picker, 'Batool Mahmoud');
    await user.click(zone.getByRole('button', { name: 'Change' }));
    const dialog = within(
      screen.getByRole('dialog', { name: 'Make Batool Mahmoud the project manager?' }),
    );
    expect(dialog.getByText('Batool Mahmoud gets full control. You stay on as a QA lead.'));
    await user.click(dialog.getByRole('button', { name: 'Change project manager' }));

    expect(
      await screen.findByText('Batool Mahmoud is now the project manager'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Danger zone' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('heading', { name: 'Project settings', level: 1 })).toHaveFocus();
    const roles = getDb()
      .memberships.filter((entry) => entry.projectId === ECOM)
      .map((entry) => [entry.personId, entry.role]);
    expect(roles).toContainEqual(['batool-mahmoud', 'project-manager']);
    expect(roles).toContainEqual(['maria-ayman', 'qa-lead']);
  });

  it('keeps the dialog open and says why when the change is refused', async () => {
    refuse(
      'post',
      '/transfer',
      {
        code: 'validation',
        message: 'Check the highlighted fields, then try again.',
        fields: { memberId: 'Batool Mahmoud just left the project.' },
      },
      422,
    );
    const { user } = visit(ECOM, 'maria-ayman');
    const zone = within(await dangerZone());

    await user.click(await zone.findByRole('button', { name: 'Change' }));
    await user.click(screen.getByRole('button', { name: 'Change project manager' }));

    expect(await screen.findByText('Batool Mahmoud just left the project.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /project manager\?$/ })).toBeInTheDocument();
  });

  it('offers to try again when the members can’t load', async () => {
    let fail = true;
    server.use(
      http.get('*/api/projects/:projectId/members', () =>
        fail
          ? HttpResponse.json({ error: { code: 'server', message: 'Down' } }, { status: 500 })
          : undefined,
      ),
    );
    const { user } = visit(ECOM, 'maria-ayman');
    const zone = within(await dangerZone());

    expect(
      await zone.findByText('Members couldn’t load. Check your connection, then try again.'),
    ).toBeInTheDocument();
    fail = false;
    await user.click(zone.getByRole('button', { name: 'Try again' }));

    expect(await zone.findByRole('combobox', { name: 'New project manager' })).toBeInTheDocument();
  });

  it('says who can take over a solo project', async () => {
    visit(LIB);
    const zone = within(await dangerZone());

    expect(
      await zone.findByText(/Only someone already in the project can take over/),
    ).toBeInTheDocument();
    expect(zone.getByRole('link', { name: 'Invite them from Members' })).toHaveAttribute(
      'href',
      `/projects/${LIB}/members`,
    );
    expect(zone.queryByRole('button', { name: 'Change' })).not.toBeInTheDocument();
  });

  it('deletes the project once its name is typed, then goes to Your projects', async () => {
    const db = getDb();
    const count = (items: { projectId: string }[]) =>
      items.filter((entry) => entry.projectId === LIB).length;
    const lost = [
      `${String(count(db.requirements))} requirements`,
      `${String(count(db.testCases))} test cases`,
      `${String(count(db.runs))} runs`,
      `${String(count(db.defects))} defects`,
    ];
    const { user, router } = visit(LIB);
    const zone = within(await dangerZone());

    await user.click(zone.getByRole('button', { name: 'Delete project' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Delete Library system?' }));
    expect(
      dialog.getByText(
        `${lost.slice(0, 3).join(', ')}, and ${lost[3] ?? ''} will be deleted for everyone. Type the project name to confirm.`,
      ),
    ).toBeInTheDocument();
    const confirm = dialog.getByRole('button', { name: 'Delete forever' });
    const name = dialog.getByLabelText('Project name');

    await user.type(name, 'library system');
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    await user.clear(name);
    await user.type(name, 'Library system');
    await user.click(confirm);

    expect(await screen.findByText('Library system deleted')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/projects');
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Your projects', level: 1 })).toHaveFocus(),
    );
    expect(screen.queryByText('Course project, solo workspace')).not.toBeInTheDocument();
    expect(getDb().projects.some((project) => project.id === LIB)).toBe(false);
  });

  it('keeps the project and shows the error when deleting fails', async () => {
    refuse('delete', '', {
      code: 'conflict',
      message: 'A test run is still in progress. Finish it first.',
    });
    const { user, router } = visit(LIB);
    const zone = within(await dangerZone());

    await user.click(zone.getByRole('button', { name: 'Delete project' }));
    await user.type(
      within(screen.getByRole('dialog')).getByLabelText('Project name'),
      'Library system',
    );
    await user.click(screen.getByRole('button', { name: 'Delete forever' }));

    expect(
      await screen.findByText('A test run is still in progress. Finish it first.'),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/projects/${LIB}/settings`);
    expect(getDb().projects.some((project) => project.id === LIB)).toBe(true);
  });
});
