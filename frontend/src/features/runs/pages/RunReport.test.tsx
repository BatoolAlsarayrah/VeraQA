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
const CLINIC = 'clinic-booking-app';

function visit(projectId: string, run: number, testCaseId: string) {
  const router = createMemoryRouter(routes, {
    initialEntries: [`/projects/${projectId}/runs/${String(run)}/${testCaseId}`],
  });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
}

type User = ReturnType<typeof userEvent.setup>;

const mark = async (user: User, n: number, label: string) => {
  const group = await screen.findByRole('group', { name: `Result of step ${String(n)}` });
  await user.click(within(group).getByRole('button', { name: label }));
};
const dialog = () => screen.findByRole('dialog', { name: 'Report defect' });
const newest = () => getDb().defects.at(-1);
const entry = (testCaseId: string) =>
  getDb().entries.find(
    (item) => item.projectId === ECOM && item.run === 12 && item.testCaseId === testCaseId,
  );
const chainState = () => screen.getByRole('list', { name: /^Where TC-\d+ is in the workflow/ });

describe('Report defect on Run a test', () => {
  it('reports a failed step with what the test already knows', async () => {
    const user = userEvent.setup();
    visit(ECOM, 12, 'TC-032');

    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Fail');
    await user.type(
      screen.getByLabelText('What actually happened?'),
      'The count stayed at 4 after signing in. It reset an hour later.',
    );
    const report = screen.getByRole('button', { name: 'Report defect' });
    await user.click(report);
    await user.click(within(await dialog()).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(report).toHaveFocus();
    await user.click(report);

    const form = await dialog();
    expect(within(form).getByText('Linked to', { exact: false }).parentElement).toHaveTextContent(
      'REQ-014SC-007TC-032Run 12 step 2',
    );
    expect(within(form).getByLabelText('Title')).toHaveValue(
      'The count stayed at 4 after signing in',
    );
    expect(within(form).getByLabelText('Severity')).toHaveValue('high');
    expect(within(form).getByLabelText('Priority')).toHaveValue('medium');
    expect(within(form).getByLabelText('Expected')).toHaveValue(
      '“Incorrect password” each time, and the account stays active.',
    );
    expect(within(form).queryByRole('combobox', { name: 'Environment' })).not.toBeInTheDocument();
    expect(
      within(form).getByRole('heading', { name: 'Environment' }).nextElementSibling,
    ).toHaveTextContent('Staging, Chrome 130');
    expect(within(form).getByRole('textbox', { name: 'Name of value 1' })).toHaveValue('Email');
    expect(within(form).getByRole('textbox', { name: 'Value 1' })).toHaveValue(
      'test.user@shop.com',
    );
    await user.clear(within(form).getByRole('textbox', { name: 'Name of value 1' }));
    await user.type(within(form).getByRole('textbox', { name: 'Name of value 1' }), 'Account');
    await user.clear(within(form).getByRole('textbox', { name: 'Value 1' }));
    await user.type(within(form).getByRole('textbox', { name: 'Value 1' }), 'sara@example.com');
    await user.click(within(form).getByRole('button', { name: 'Remove value 2' }));
    await user.click(within(form).getByRole('button', { name: 'Remove value 2' }));
    await user.click(within(form).getByRole('button', { name: 'Report defect' }));

    const toast = await screen.findByText(/^BUG-\d+ reported\. .+ is notified\.$/);
    const defect = newest();
    expect(toast).toHaveTextContent(`${defect?.id ?? ''} reported.`);
    expect(defect).toMatchObject({
      source: { run: 12, testCaseId: 'TC-032', step: 2 },
      actual: 'The count stayed at 4 after signing in. It reset an hour later.',
      description: 'The count stayed at 4 after signing in',
      priority: 'medium',
      environment: 'Staging, Chrome 130',
      evidence: [],
    });
    expect(defect?.testData).toEqual([{ label: 'Account', value: 'sara@example.com' }]);
    expect(defect?.steps).toHaveLength(2);
    await waitFor(() => expect(chainState()).toHaveTextContent(`${defect?.id ?? ''}Open`));
    expect(screen.queryByRole('button', { name: 'Report defect' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('What actually happened?')).toHaveFocus();
    expect(
      within(screen.getByRole('group', { name: 'Result of step 1' })).getByRole('button', {
        name: 'Pass',
      }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('uses AI to fill an editable draft without creating the defect', async () => {
    const user = userEvent.setup();
    visit(ECOM, 12, 'TC-032');
    const actual = 'The account locked after the second try.';
    const defectsBefore = getDb().defects.length;

    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Fail');
    expect(entry('TC-032')?.result).toBe('not-run');
    await user.type(screen.getByLabelText('What actually happened?'), actual);
    await user.click(screen.getByRole('button', { name: 'Report defect' }));

    const form = await dialog();
    await user.click(within(form).getByRole('button', { name: 'Draft with AI' }));

    await waitFor(() =>
      expect(within(form).getByLabelText('Title')).toHaveValue(
        'The account locked after the second try',
      ),
    );
    expect(within(form).getByLabelText('Description')).toHaveValue(
      `Test did not meet the expected result at step 2. Tester observation: ${actual}.`,
    );
    expect(within(form).getByLabelText('Severity')).toHaveValue('medium');
    expect(within(form).getByLabelText('Expected')).toHaveValue('The expected behavior occurs.');
    expect(within(form).getByLabelText('Actual')).toHaveValue(actual);
    expect(getDb().defects).toHaveLength(defectsBefore);
    expect(entry('TC-032')?.result).toBe('not-run');
    expect(within(form).getByRole('button', { name: 'Report defect' })).toBeEnabled();
    await user.click(within(form).getByRole('button', { name: 'Report defect' }));
    await screen.findByText(/^BUG-\d+ reported\./);
    expect(newest()).toMatchObject({ actual });
    expect(newest()?.description).toContain(actual);
  });

  it('fills a failed step’s actual result from the report, so it saves', async () => {
    const user = userEvent.setup();
    visit(ECOM, 12, 'TC-032');
    const actual = 'The account locked after the second try.';

    await mark(user, 1, 'Pass');
    await mark(user, 2, 'Fail');
    expect(screen.getByLabelText('What actually happened?')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: 'Report defect' }));
    const form = await dialog();
    await user.type(within(form).getByLabelText('Actual'), actual);
    await user.type(
      within(form).getByLabelText('Description'),
      'The account locks after two failed attempts.',
    );
    await user.type(within(form).getByLabelText('Title'), 'Account locks early');
    await user.click(within(form).getByRole('button', { name: 'Report defect' }));
    await screen.findByText(/^BUG-\d+ reported\./);

    expect(screen.getByLabelText('What actually happened?')).toHaveValue(actual);
    await user.click(screen.getByRole('button', { name: 'Save result' }));
    await waitFor(() => expect(entry('TC-032')?.result).toBe('failed'));
    expect(entry('TC-032')?.steps[1]).toMatchObject({ result: 'failed', actual });
    expect(screen.queryByText('Say what happened instead.')).not.toBeInTheDocument();
  });

  it('fills a blocked step’s details from the report of the defect that blocks it', async () => {
    const user = userEvent.setup();
    visit(ECOM, 12, 'TC-032');
    const actual = 'The sign-in page returns a server error.';

    await mark(user, 1, 'Blocked');
    await user.selectOptions(screen.getByLabelText('Why is it blocked?'), 'Blocked by a defect');
    await user.click(screen.getByRole('button', { name: 'Or report a new defect' }));
    const form = await dialog();
    await user.type(within(form).getByLabelText('Actual'), actual);
    await user.click(within(form).getByRole('button', { name: 'Draft with AI' }));
    await waitFor(() =>
      expect(within(form).getByLabelText('Title')).toHaveValue(
        'The sign-in page returns a server error',
      ),
    );
    await user.click(within(form).getByRole('button', { name: 'Report defect' }));
    await screen.findByText(/^BUG-\d+ reported\./);

    expect(screen.getByLabelText('Details (optional)')).toHaveValue(actual);
    await user.click(screen.getByRole('button', { name: 'Save result' }));
    await waitFor(() => expect(entry('TC-032')?.result).toBe('blocked'));
    expect(entry('TC-032')?.blocked).toMatchObject({ details: actual, defectId: newest()?.id });
  });

  it('offers only people who can fix defects as the developer', async () => {
    const user = userEvent.setup();
    visit(ECOM, 12, 'TC-032');

    await mark(user, 1, 'Fail');
    await user.click(screen.getByRole('button', { name: 'Report defect' }));

    const select = within(await dialog()).getByLabelText('Assigned developer');
    const people = getDb().memberships.filter((item) => item.projectId === ECOM);
    const names = within(select)
      .getAllByRole('option')
      .slice(1)
      .map((option) => option.textContent);
    expect(names.length).toBeGreaterThan(0);
    expect(names).not.toContain('Batool Hani');
    expect(people.length).toBeGreaterThan(names.length);
  });

  it('reports the defect that blocks a step and chooses it in Blocked by', async () => {
    const user = userEvent.setup();
    visit(ECOM, 12, 'TC-032');

    await mark(user, 1, 'Blocked');
    await user.selectOptions(screen.getByLabelText('Why is it blocked?'), 'Blocked by a defect');
    await user.click(screen.getByRole('button', { name: 'Or report a new defect' }));

    const form = await dialog();
    expect(within(form).getByText(/step 1, blocked$/)).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Report defect' }));
    expect(await within(form).findByText('Give the defect a title.')).toBeInTheDocument();

    await user.type(within(form).getByLabelText('Title'), 'Sign-in page doesn’t load');
    await user.type(within(form).getByLabelText('Description'), 'The sign-in page is unavailable.');
    await user.type(within(form).getByLabelText('Actual'), 'A blank page.');
    await user.click(within(form).getByRole('button', { name: 'Report defect' }));

    await screen.findByText(/^BUG-\d+ reported\./);
    const id = newest()?.id ?? '';
    await waitFor(() => expect(screen.getByLabelText('Blocked by')).toHaveValue(id));
    expect(screen.getByText(new RegExp(`^Blocked at step 1 by ${id} \\(Open\\)`))).toBeVisible();
  });

  it('doesn’t offer Report defect when QA engineers can’t report defects', async () => {
    const user = userEvent.setup();
    const project = getDb().projects.find((item) => item.id === CLINIC);
    if (project) {
      project.settings.rules = { ...project.settings.rules, engineersReportDefects: false };
    }
    visit(CLINIC, 3, 'TC-004');

    await mark(user, 1, 'Fail');
    await user.type(screen.getByLabelText('What actually happened?'), 'Double booked.');

    expect(screen.queryByRole('button', { name: 'Report defect' })).not.toBeInTheDocument();
  });

  it('doesn’t offer a second report once one exists', async () => {
    visit(ECOM, 12, 'TC-031');
    expect(await screen.findByText(/^What actually happened:/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Report defect' })).not.toBeInTheDocument();
  });
});

describe('Environment on Run a test', () => {
  it('keeps the environment a test used after Project settings removes it', async () => {
    const project = getDb().projects.find((item) => item.id === ECOM);
    if (project) project.settings.environments = ['Staging, Edge 131'];
    const test = entry('TC-032');
    if (test) test.environment = 'Staging, Firefox 132';
    visit(ECOM, 12, 'TC-032');

    const select = await screen.findByLabelText('Environment');

    expect(select).toHaveValue('Staging, Firefox 132');
    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Staging, Firefox 132', 'Staging, Chrome 130', 'Staging, Edge 131']);
  });
});
