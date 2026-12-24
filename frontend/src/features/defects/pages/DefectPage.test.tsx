import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http } from 'msw';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { setCurrentProject } from '@/lib';
import { getDb } from '@/mocks/db';
import { mockServer, server } from '@/mocks/server';
import { nodeUploads } from '@/test/uploads';

mockServer();

const ECOM = 'e-commerce-portal-v2';

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') || query.includes('901px') || query.includes('1101px'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function visit(path: string, as = 'batool-hani') {
  getDb().signedIn = as;
  setCurrentProject(ECOM);
  const router = createMemoryRouter(routes, { initialEntries: [`/projects/${ECOM}/${path}`] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return router;
}

const panel = (name: string) => screen.findByRole('region', { name });

const lifecycle = () =>
  within(screen.getByRole('list', { name: 'Lifecycle' }))
    .getAllByRole('listitem')
    .map((step) => `${step.textContent}${step.getAttribute('aria-current') ? ' (current)' : ''}`);

describe('Defect details', () => {
  it('shows a fixed defect to QA with what happens next and the line back to its requirement', async () => {
    visit('defects/BUG-007');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Account locks after 6 failed attempts instead of 5',
      }),
    ).toBeInTheDocument();
    expect(lifecycle()).toEqual([
      'Open, done',
      'In progress, done',
      'Fixed (current)',
      'Retest',
      'Closed',
    ]);

    const next = await panel('What happens next');
    expect(within(next).getByRole('heading', { name: 'Fixed' })).toBeInTheDocument();
    expect(
      within(next).getByText('Qays Kaled fixed it on Staging. Start the retest when you’re ready.'),
    ).toBeInTheDocument();

    const details = await panel('Details');
    expect(
      within(details)
        .getAllByRole('listitem')
        .map((step) => step.textContent),
    ).toContain('Sign in with the wrong password a 5th time.');
    expect(within(details).getByText('Qays Kaled')).toBeInTheDocument();
    expect(within(details).getByText('248 KB, attached in Run 12')).toBeInTheDocument();
    expect(within(details).getByText('Wrong password').nextElementSibling).toHaveTextContent(
      'Wrong#123',
    );

    const notes = await panel('Developer notes');
    expect(within(notes).getByText('wrote a fix note', { exact: false })).toBeInTheDocument();

    const line = await panel('Back along the line');
    expect(within(line).getByRole('link', { name: 'Run 12' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/runs/12/TC-031`,
    );
    expect(within(line).getByRole('link', { name: 'REQ-014' })).toBeInTheDocument();
    expect(within(line).getByRole('link', { name: 'Open traceability map' })).toHaveAttribute(
      'href',
      `/projects/${ECOM}/traceability?requirement=REQ-014`,
    );
  });

  it('lets QA add evidence to an existing defect', async () => {
    await nodeUploads();
    const user = userEvent.setup();
    visit('defects/BUG-012');

    const details = await panel('Details');
    const file = new File(['screenshot'], 'follow-up.png', { type: 'image/png' });
    await user.upload(within(details).getByLabelText('Evidence file'), file);

    expect(await within(details).findByRole('link', { name: 'follow-up.png' })).toBeInTheDocument();
    expect(
      getDb().defects.find((entry) => entry.projectId === ECOM && entry.id === 'BUG-012')?.evidence,
    ).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'follow-up.png' })]));
  });

  it('requires confirmation before deleting evidence from an existing defect', async () => {
    const user = userEvent.setup();
    const evidence = getDb().defects.find((entry) => entry.id === 'BUG-007')?.evidence[0];
    expect(evidence).toBeDefined();
    visit('defects/BUG-007');

    const details = await panel('Details');
    const removeButton = () =>
      within(details).getByRole('button', { name: `Remove ${evidence?.name}` });
    await user.click(removeButton());
    const confirmation = screen.getByRole('dialog', { name: 'Delete evidence?' });
    expect(getDb().defects.find((entry) => entry.id === 'BUG-007')?.evidence).toContainEqual(
      evidence,
    );
    await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }));
    expect(getDb().defects.find((entry) => entry.id === 'BUG-007')?.evidence).toContainEqual(
      evidence,
    );

    await user.click(removeButton());
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete evidence?' })).getByRole('button', {
        name: 'Delete evidence',
      }),
    );
    await waitFor(() =>
      expect(
        getDb()
          .defects.find((entry) => entry.id === 'BUG-007')
          ?.evidence.some((entry) => entry.id === evidence?.id),
      ).toBe(false),
    );
  });

  it('shows a reopened defect’s retests and history to its developer, without the trace', async () => {
    visit('defects/BUG-003', 'qays-kaled');

    expect(await screen.findByText('Reopened once')).toBeInTheDocument();
    expect(lifecycle()[0]).toBe('Reopened (current)');
    const next = await panel('What happens next');
    expect(within(next).getByRole('heading', { name: 'Retest failed' })).toBeInTheDocument();
    expect(within(next).getByText('The fix didn’t hold. Pick it up again.')).toBeInTheDocument();
    const details = await panel('Details');
    expect(within(details).getByText('Qays Kaled (you)')).toBeInTheDocument();
    expect(within(details).getByText('Card').nextElementSibling).toHaveTextContent(
      '4111 1111 1111 1111',
    );

    const history = await panel('History and retests');
    expect(within(history).getByText('1 retest, 1 failed')).toBeInTheDocument();
    expect(within(history).getByText(/failed retest 1 and reopened it/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Back along the line' })).not.toBeInTheDocument();
  });

  it('shows an invalid defect with the developer’s reason', async () => {
    visit('defects/BUG-011');

    const next = await panel('What happens next');
    expect(within(next).getByRole('heading', { name: 'Marked invalid' })).toBeInTheDocument();
    expect(
      within(await panel('Developer notes')).getByText('gave a reason for marking it invalid', {
        exact: false,
      }),
    ).toBeInTheDocument();
    expect(lifecycle()[0]).toBe('Invalid (current)');
  });

  it('names the developer an open defect is waiting for', async () => {
    visit('defects/BUG-012');

    const next = await panel('What happens next');
    expect(
      within(next).getByRole('heading', { name: 'Waiting for Lina Saeed' }),
    ).toBeInTheDocument();
  });

  it('keeps a date’s capitals in the line back from an older run', async () => {
    visit('defects/BUG-012');

    const line = await panel('Back along the line');
    const run = within(line).getByRole('link', { name: 'Run 11' }).nextElementSibling;
    expect(run?.textContent).toMatch(/^Failed at step 1, /);
    expect(run?.textContent).not.toMatch(/, [a-z]/);
  });

  it('says when a defect doesn’t exist', async () => {
    visit('defects/BUG-404');

    expect(await screen.findByText('BUG-404 doesn’t exist')).toBeInTheDocument();
  });

  it('shows the new status when the defect is opened right after a move on the board', async () => {
    server.use(
      http.post('*/api/projects/:projectId/defects/:defectId/start-retest', async () => {
        await delay(300);
      }),
    );
    const user = userEvent.setup();
    visit('defects');

    await user.click(await screen.findByRole('button', { name: 'Move BUG-007 to…' }));
    const trigger = screen.getByRole('button', { name: 'Move BUG-007 to…' });
    const menu = document.getElementById(trigger.getAttribute('popovertarget') ?? '');
    await user.click(within(menu!).getByRole('button', { name: 'Retest', hidden: true }));
    await user.click(
      screen.getByRole('link', { name: 'Account locks after 6 failed attempts instead of 5' }),
    );

    const next = await panel('What happens next');
    expect(within(next).getByRole('heading', { name: 'Retest 1' })).toBeInTheDocument();
    expect(lifecycle()).toContain('Retest (current)');
    await act(() => Promise.resolve());
    expect(getDb().defects.find((d) => d.projectId === ECOM && d.id === 'BUG-007')?.status).toBe(
      'retest',
    );
  });
});
