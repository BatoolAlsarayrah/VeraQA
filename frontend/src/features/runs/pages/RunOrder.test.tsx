import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';

mockServer();

const ECOM = 'e-commerce-portal-v2';

function visit() {
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${ECOM}/runs/12/TC-032`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return userEvent.setup();
}

type User = ReturnType<typeof userEvent.setup>;

const row = (n: number) => screen.getByText(`Step ${String(n)}:`).closest('li') ?? document.body;
const verdicts = (n: number) =>
  within(row(n)).queryByRole('group', { name: `Result of step ${String(n)}` });
const mark = async (user: User, n: number, label: string) => {
  await screen.findByText(`Step ${String(n)}:`);
  const group = verdicts(n);
  if (!group) throw new Error(`Step ${String(n)} can't be marked`);
  await user.click(within(group).getByRole('button', { name: label }));
};
const pressed = (n: number, label: string) =>
  within(row(n)).getByRole('button', { name: label }).getAttribute('aria-pressed');
const entry = () =>
  getDb().entries.find(
    (item) => item.projectId === ECOM && item.run === 12 && item.testCaseId === 'TC-032',
  );
const draftSteps = () => {
  const drafts = JSON.parse(localStorage.getItem('veraqa-results') ?? '{}') as Record<
    string,
    { steps: { result: string }[] }
  >;
  return drafts[`${ECOM}/12/TC-032`]?.steps.map((step) => step.result);
};

describe('Steps run in order on Run a test', () => {
  it('only offers the next step, and says which one it is', async () => {
    const user = visit();
    await mark(user, 1, 'Pass');
    await waitFor(() => expect(verdicts(2)).not.toBeNull());

    expect(within(row(1)).getByRole('button', { name: 'Pass' })).toHaveFocus();
    expect(screen.getByText('Step 2 is next.')).toBeInTheDocument();
    for (const n of [3, 4]) {
      expect(verdicts(n)).toBeNull();
      expect(within(row(n)).getByText('Not run yet')).toBeInTheDocument();
    }
  });

  it('ends the test at a failed step, and saves it', async () => {
    const user = visit();
    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Fail');

    for (const n of [3, 4]) {
      expect(verdicts(n)).toBeNull();
      expect(within(row(n)).getByText('Not run, failed at step 2')).toBeInTheDocument();
    }
    expect(screen.getByText(/^Step 2 failed\./)).toBeInTheDocument();
    await user.type(screen.getByLabelText('What actually happened?'), 'The count kept going.');
    await user.click(screen.getByRole('button', { name: 'Save result' }));

    await waitFor(() => expect(entry()?.result).toBe('failed'));
    expect(entry()?.steps.map((step) => step.result)).toEqual([
      'passed',
      'failed',
      'not-run',
      'not-run',
    ]);
  });

  it('ends the test at a blocked step', async () => {
    const user = visit();
    await mark(user, 1, 'Blocked');

    for (const n of [2, 3, 4]) {
      expect(verdicts(n)).toBeNull();
      expect(within(row(n)).getByText('Not run, blocked at step 1')).toBeInTheDocument();
    }
  });

  it('clears the later steps when an earlier one changes, and Undo brings them back', async () => {
    const user = visit();
    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Pass');
    await mark(user, 3, 'Pass');
    await mark(user, 4, 'Fail');
    await user.type(screen.getByLabelText('What actually happened?'), 'Still locked.');

    await mark(user, 2, 'Fail');
    expect(await screen.findByText('Steps 3–4 cleared')).toBeInTheDocument();
    expect(within(row(4)).getByText('Not run, failed at step 2')).toBeInTheDocument();
    await waitFor(() => expect(draftSteps()).toEqual(['passed', 'failed', 'not-run', 'not-run']));

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(pressed(4, 'Fail')).toBe('true'));
    expect(pressed(2, 'Pass')).toBe('true');
    expect(pressed(3, 'Pass')).toBe('true');
    expect(within(row(4)).getByLabelText('What actually happened?')).toHaveValue('Still locked.');
    await waitFor(() => expect(draftSteps()).toEqual(['passed', 'passed', 'passed', 'failed']));
  });

  it('brings back a later blocked step with its details', async () => {
    const user = visit();
    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Blocked');
    await user.selectOptions(screen.getByLabelText('Why is it blocked?'), 'Other');
    await user.type(screen.getByLabelText('Details'), 'The staging server is down.');

    await mark(user, 1, 'Fail');
    expect(await screen.findByText('Step 2 cleared')).toBeInTheDocument();
    expect(screen.queryByLabelText('Why is it blocked?')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByLabelText('Details')).toHaveValue('The staging server is down.');
    expect(screen.getByLabelText('Why is it blocked?')).toHaveValue('other');
  });

  it('says nothing was cleared when no later step had a result', async () => {
    const user = visit();
    await mark(user, 1, 'Pass');
    await mark(user, 1, 'Fail');

    expect(screen.getByText(/^Step 1 failed\./)).toBeInTheDocument();
    expect(screen.queryByText(/cleared$/)).not.toBeInTheDocument();
  });
});
