import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';
import { focusedTitle } from '@/test/focus';

mockServer();

const ECOM = 'e-commerce-portal-v2';

function visit(run: number, testCaseId: string) {
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${ECOM}/runs/${String(run)}/${testCaseId}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const entry = (run: number, id: string) =>
  getDb().entries.find(
    (item) => item.projectId === ECOM && item.run === run && item.testCaseId === id,
  );
const step = (n: number) => screen.getByRole('group', { name: `Result of step ${String(n)}` });
const row = (n: number) => screen.getByText(`Step ${String(n)}:`).closest('li') ?? document.body;
const mark = async (user: ReturnType<typeof userEvent.setup>, n: number, label: string) => {
  await user.click(within(step(n)).getByRole('button', { name: label }));
};
const stepCount = (id: string) =>
  getDb().testCases.find((item) => item.projectId === ECOM && item.id === id)?.steps.length ?? 0;
const chainState = () => screen.getByRole('list', { name: /^Where TC-\d+ is in the workflow/ });
const passAll = async (user: ReturnType<typeof userEvent.setup>, id: string) => {
  for (let n = 1; n <= stepCount(id); n += 1) await mark(user, n, 'Pass');
};
const mine = () =>
  getDb().entries.filter(
    (item) => item.projectId === ECOM && item.run === 12 && item.assigneeId === 'batool-hani',
  );

describe('Run a test', () => {
  it('shows the test case, where it is in the run and what to do', async () => {
    visit(12, 'TC-032');

    const title = await screen.findByRole('heading', {
      level: 1,
      name: /^TC-032 Reset the failed-attempt count/,
    });
    expect(within(title).getByText('TC-032')).toHaveClass('font-mono');
    expect(
      await screen.findByText(/^Run 12 · Sprint 4 regression\. Case \d+ of 34\.$/),
    ).toBeVisible();
    expect(chainState()).toHaveTextContent('Run 12Not run yet');
    expect(screen.getByText('Step 1 is next.')).toBeInTheDocument();
    expect(within(step(1)).getByRole('button', { name: 'Pass' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('passes every step, saves and opens your next test', async () => {
    const user = userEvent.setup();
    const router = visit(12, 'TC-032');
    await screen.findByRole('group', { name: 'Result of step 1' });

    await passAll(user, 'TC-032');
    expect(within(step(1)).getByRole('button', { name: 'Pass' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Every step passed.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save result' }));

    const toast = await screen.findByText(/^TC-032 passed\. Next: TC-\d+$/);
    const next = /TC-\d+$/.exec(toast.textContent)?.[0] ?? '';
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/projects/${ECOM}/runs/12/${next}`);
    });
    expect(mine().find((item) => item.testCaseId === next)?.result).toBe('not-run');
    expect(entry(12, 'TC-032')?.result).toBe('passed');
    expect(entry(12, 'TC-032')?.recordedBy).toBe('batool-hani');
    await waitFor(() => expect(focusedTitle()).toMatch(new RegExp(`^${next} `)));
  });

  it('says you’re done when nothing assigned to you is left', async () => {
    const user = userEvent.setup();
    for (const item of mine()) {
      if (item.testCaseId === 'TC-032') continue;
      item.result = 'passed';
      item.readyToRunAgain = false;
    }
    visit(12, 'TC-032');
    await screen.findByRole('group', { name: 'Result of step 1' });

    await passAll(user, 'TC-032');
    await user.click(screen.getByRole('button', { name: 'Save result' }));

    const done = await screen.findByRole('heading', {
      name: 'You’re done with Run 12 · Sprint 4 regression',
    });
    await waitFor(() => expect(done).toHaveFocus());
    expect(screen.getByText('TC-032 passed')).toBeInTheDocument();
    expect(screen.getByText(/^Nothing assigned to you is left to run\. Run 12 has /)).toBeVisible();
    const panel = done.closest('section') ?? document.body;
    expect(within(panel).getByRole('link', { name: 'Back to Run 12' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/runs/12`,
    );
  });

  it('keeps unsaved results as a draft until they’re saved or cleared', async () => {
    const user = userEvent.setup();
    visit(12, 'TC-032');
    await screen.findByRole('group', { name: 'Result of step 1' });
    expect(screen.queryByText('Unsaved results.')).not.toBeInTheDocument();

    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Fail');
    await user.type(screen.getByLabelText('What actually happened?'), 'Still 4.');
    cleanup();

    visit(12, 'TC-032');
    expect(await screen.findByText('Unsaved results.')).toBeInTheDocument();
    expect(within(step(1)).getByRole('button', { name: 'Pass' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByLabelText('What actually happened?')).toHaveValue('Still 4.');

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('Unsaved results.')).not.toBeInTheDocument();
    expect(within(step(1)).getByRole('button', { name: 'Pass' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(localStorage.getItem('veraqa-results')).toBeNull();
  });

  it('brings back a draft over a saved result, and Clear shows the saved one again', async () => {
    const user = userEvent.setup();
    visit(12, 'TC-031');
    await user.click(await screen.findByRole('button', { name: 'Run again' }));
    await mark(user, 1, 'Pass');
    cleanup();

    visit(12, 'TC-031');
    expect(await screen.findByText('Unsaved results.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/^What actually happened:/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Run again' })).toBeInTheDocument();
  });

  it('asks before leaving with unsaved results, and keeps them', async () => {
    const user = userEvent.setup();
    const router = visit(12, 'TC-032');
    await screen.findByRole('group', { name: 'Result of step 1' });

    await mark(user, 1, 'Pass');
    await user.click(screen.getByRole('link', { name: 'Run 12' }));
    const dialog = await screen.findByRole('dialog', { name: 'Leave TC-032 without saving?' });
    expect(
      within(dialog).getByText('Your step results stay here as an unsaved draft.'),
    ).toBeVisible();

    await user.click(within(dialog).getByRole('button', { name: 'Keep testing' }));
    expect(router.state.location.pathname).toBe(`/projects/${ECOM}/runs/12/TC-032`);

    await user.click(screen.getByRole('link', { name: 'Run 12' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leave' }),
    );
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/projects/${ECOM}/runs/12`);
    });
    expect(localStorage.getItem('veraqa-results')).toContain('TC-032');
  });

  it('asks what happened when a step fails', async () => {
    const user = userEvent.setup();
    visit(12, 'TC-032');
    await screen.findByRole('group', { name: 'Result of step 1' });

    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Fail');
    expect(chainState()).toHaveTextContent('Run 12Failed at step 2');
    expect(screen.getByText(/^Step 2 failed\. Report it from that step/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save result' }));
    expect(await screen.findByText('Say what happened instead.')).toBeInTheDocument();

    await user.type(
      screen.getByLabelText('What actually happened?'),
      'The count stayed at 4 after signing in.',
    );
    await user.click(screen.getByRole('button', { name: 'Save result' }));
    expect(await screen.findByText(/^TC-032 failed\. Next: TC-\d+$/)).toBeInTheDocument();
    expect(entry(12, 'TC-032')?.steps[1]).toEqual({
      n: 2,
      result: 'failed',
      actual: 'The count stayed at 4 after signing in.',
    });
  });

  it('needs every step marked unless one failed or is blocked', async () => {
    const user = userEvent.setup();
    visit(12, 'TC-032');
    await screen.findByRole('group', { name: 'Result of step 1' });

    await mark(user, 1, 'Pass');
    await user.click(screen.getByRole('button', { name: 'Save result' }));
    expect(
      await screen.findByText('Mark every step, or the step that failed or is blocked.'),
    ).toBeInTheDocument();
    expect(entry(12, 'TC-032')?.result).toBe('not-run');
  });

  it('blocks a step by a defect, skips the rest and runs it again later', async () => {
    const user = userEvent.setup();
    const router = visit(12, 'TC-032');
    await screen.findByRole('group', { name: 'Result of step 1' });

    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Blocked');
    expect(screen.getAllByText('Not run, blocked at step 2').length).toBe(stepCount('TC-032') - 2);
    expect(chainState()).toHaveTextContent('Run 12Blocked at step 2');

    await user.click(screen.getByRole('button', { name: 'Save result' }));
    expect(await screen.findByText('Choose why it’s blocked.')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Why is it blocked?'), 'Blocked by a defect');
    await user.click(screen.getByRole('button', { name: 'Save result' }));
    expect(
      await screen.findByText('Choose the defect that blocks it, or report a new one.'),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Blocked by'), 'BUG-003, Reopened');
    expect(chainState()).toHaveTextContent('BUG-003Reopened');
    expect(screen.getByText(/^Blocked at step 2 by BUG-003 \(Reopened\)\./)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Run again later' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/projects/${ECOM}/runs/12`);
    });
    await waitFor(() => expect(focusedTitle()).toBe('Run 12 · Sprint 4 regression'));
    expect(entry(12, 'TC-032')?.blocked).toMatchObject({
      step: 2,
      reason: 'blocked-by-defect',
      defectId: 'BUG-003',
    });
  });

  it('needs details when the reason is Other, and clears the block when the step passes', async () => {
    const user = userEvent.setup();
    visit(12, 'TC-032');
    await screen.findByRole('group', { name: 'Result of step 1' });

    await mark(user, 1, 'Blocked');
    await user.selectOptions(screen.getByLabelText('Why is it blocked?'), 'Other');
    await user.click(screen.getByRole('button', { name: 'Save result' }));
    expect(await screen.findByText('Say what’s blocking it.')).toBeInTheDocument();

    await mark(user, 1, 'Pass');
    expect(screen.queryByLabelText('Why is it blocked?')).not.toBeInTheDocument();
    expect(within(step(2)).getByRole('button', { name: 'Pass' })).toBeInTheDocument();
  });

  it('shows a saved result, and Run again starts over', async () => {
    const user = userEvent.setup();
    visit(12, 'TC-031');

    expect((await screen.findByText(/^What actually happened:/)).closest('p')).toHaveTextContent(
      'The account stayed active after the 5th attempt and locked after the 6th.',
    );
    expect(screen.getByText(/^Recorded by Batool Mahmoud · /)).toBeInTheDocument();
    expect(chainState()).toHaveTextContent('Run 12Failed at step 3');

    await user.click(screen.getByRole('button', { name: 'Run again' }));
    expect(within(step(1)).getByRole('button', { name: 'Fail' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(within(row(3)).queryByRole('button', { name: 'Fail' })).not.toBeInTheDocument();
    expect(within(row(3)).getByText('Not run yet')).toBeInTheDocument();
    expect(screen.getByText('Step 1 is next.')).toBeInTheDocument();
  });

  it('shows why a saved test is blocked', async () => {
    visit(12, 'TC-040');
    expect(await screen.findByText(/^Blocked by a defect · BUG-003/)).toBeInTheDocument();
    expect(screen.getByText(/^Blocked at step 2 by BUG-003 \(Reopened\)/)).toBeInTheDocument();
  });

  it('keeps a closed run’s results as they are', async () => {
    visit(11, 'TC-001');
    expect(await screen.findByText('Run 11 is closed.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Run (again|test)$/ })).not.toBeInTheDocument();
  });

  it('says when the test case isn’t in the run', async () => {
    visit(13, 'TC-001');
    expect(await screen.findByText('TC-001 isn’t in Run 13')).toBeInTheDocument();
  });
});
