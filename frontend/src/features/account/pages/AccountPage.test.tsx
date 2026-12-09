import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { keys, queryClient } from '@/lib';
import { getDb } from '@/mocks/db';
import { DEMO_PASSWORD } from '@/mocks/seed/people';
import { mockServer } from '@/mocks/server';

mockServer();

function visit() {
  const router = createMemoryRouter(routes, { initialEntries: ['/account'] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup() };
}

const section = (name: string) => screen.findByRole('region', { name });
const batool = () => getDb().people.find((person) => person.id === 'batool-hani');

describe('Account settings', () => {
  it('saves the profile and says so', async () => {
    const { user } = visit();
    const profile = await section('Profile');

    expect(within(profile).getByLabelText('First name')).toHaveValue('Batool');
    await user.clear(within(profile).getByLabelText('Last name'));
    await user.type(within(profile).getByLabelText('Last name'), 'Hani Saleh');
    await user.click(within(profile).getByRole('button', { name: 'Save profile' }));

    expect(await screen.findByText('Profile saved')).toBeInTheDocument();
    expect(batool()).toMatchObject({ firstName: 'Batool', lastName: 'Hani Saleh' });
  });

  it('puts the server’s answer on the email when someone else has it', async () => {
    const { user } = visit();
    const profile = await section('Profile');

    await user.clear(within(profile).getByLabelText('Email'));
    await user.type(within(profile).getByLabelText('Email'), 'lina.saeed@shop-team.com');
    await user.click(within(profile).getByRole('button', { name: 'Save profile' }));

    expect(
      await within(profile).findByText('Another account already uses this email.'),
    ).toBeInTheDocument();
  });

  it('changes the password after checking the current one and the match', async () => {
    const { user } = visit();
    const password = await section('Password');
    const fill = async (current: string, next: string, confirm: string) => {
      for (const [label, value] of [
        ['Current password', current],
        ['New password', next],
        ['Confirm password', confirm],
      ] as const) {
        await user.clear(within(password).getByLabelText(label));
        await user.type(within(password).getByLabelText(label), value);
      }
      await user.click(within(password).getByRole('button', { name: 'Update password' }));
    };

    expect(within(password).getByLabelText('New password')).toHaveAccessibleDescription(
      'At least 8 characters, with a number.',
    );
    await fill(DEMO_PASSWORD, 'Fresh#2027', 'Fresh#2028');
    expect(within(password).getByLabelText('Confirm password')).toHaveAccessibleDescription(
      'The two passwords don’t match. Type the new one again.',
    );

    await fill('Wrong#1234', 'Fresh#2027', 'Fresh#2027');
    expect(
      await within(password).findByText('That isn’t your current password.'),
    ).toBeInTheDocument();

    await fill(DEMO_PASSWORD, 'Fresh#2027', 'Fresh#2027');
    expect(await screen.findByText('Password updated')).toBeInTheDocument();
    expect(batool()?.password).toBe('Fresh#2027');
  });

  it('offers the emails for every kind of work the person does, and saves a switch', async () => {
    const { user } = visit();
    const emails = await section('Email me when');

    const switches = await within(emails).findAllByRole('switch');
    expect(switches).toHaveLength(11);
    const closed = within(emails).getByRole('switch', { name: /A defect I fixed is closed/ });
    expect(closed).not.toBeChecked();
    await user.click(closed);

    expect(closed).toBeChecked();
    await waitFor(() => expect(getDb().emailSettings['batool-hani']?.['fix-closed']).toBe(true));
  });

  it('lists the person’s role in each project', async () => {
    visit();

    expect(await section('Your projects')).toHaveTextContent(
      'E-Commerce Portal v2QA leadClinic booking appQA engineerPayments APIDeveloperLibrary systemProject manager',
    );
  });

  it('switches the theme at once and confirms it', async () => {
    const { user } = visit();

    await user.click(await screen.findByRole('radio', { name: 'Dark' }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(await screen.findByText('Theme set to dark')).toBeInTheDocument();
  });

  it('signs out', async () => {
    const { user, router } = visit();

    await user.click(await screen.findByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/signin'));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(getDb().signedIn).toBeNull();
    await waitFor(() => expect(queryClient.getQueryData(keys.session)).toBeUndefined());
    expect(router.state.location.pathname).toBe('/signin');
  });
});
