import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Providers } from '@/app/providers';
import { routes } from '@/app/routes';
import { getDb } from '@/mocks/db';
import { mockServer } from '@/mocks/server';
import { nodeUploads } from '@/test/uploads';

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
}

const entry = (run: number, id: string) =>
  getDb().entries.find(
    (item) => item.projectId === ECOM && item.run === run && item.testCaseId === id,
  );
const png = (name: string) => new File(['x'.repeat(2048)], name, { type: 'image/png' });

describe('Evidence on Run a test', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the screenshots already attached', async () => {
    visit(12, 'TC-031');

    const list = await screen.findByRole('list', { name: 'Evidence for TC-031' });
    const chip = within(list).getByRole('listitem');
    expect(chip).toHaveTextContent('PNGTC-031-step-3.png248 KB');
    expect(within(chip).getByRole('button', { name: 'Remove TC-031-step-3.png' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Attach another screenshot' })).toBeVisible();
  });

  it('attaches a screenshot', async () => {
    await nodeUploads();
    const user = userEvent.setup();
    visit(12, 'TC-032');

    await screen.findByRole('button', { name: 'Attach a screenshot' });
    await user.upload(screen.getByLabelText('Screenshot'), png('TC-032-step-2.png'));

    expect(await screen.findByText('Screenshot attached')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Evidence for TC-032' });
    expect(within(list).getByText('TC-032-step-2.png')).toBeVisible();
    expect(entry(12, 'TC-032')?.evidence.map((file) => file.name)).toEqual(['TC-032-step-2.png']);
  });

  it('takes PNG or JPG images only', async () => {
    const user = userEvent.setup({ applyAccept: false });
    visit(12, 'TC-032');

    await screen.findByRole('button', { name: 'Attach a screenshot' });
    await user.upload(
      screen.getByLabelText('Screenshot'),
      new File(['x'], 'notes.pdf', { type: 'application/pdf' }),
    );

    expect(await screen.findByText('Use a PNG or JPG image.')).toHaveAttribute('role', 'alert');
    expect(entry(12, 'TC-032')?.evidence).toEqual([]);
  });

  it('removes a screenshot once the Undo toast closes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    visit(12, 'TC-031');

    await user.click(await screen.findByRole('button', { name: 'Remove TC-031-step-3.png' }));

    expect(await screen.findByText('TC-031-step-3.png removed')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Evidence' })).toHaveFocus();
    expect(screen.queryByRole('list', { name: 'Evidence for TC-031' })).not.toBeInTheDocument();
    expect(entry(12, 'TC-031')?.evidence).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    await waitFor(() => expect(entry(12, 'TC-031')?.evidence).toEqual([]));
    vi.useRealTimers();
  });

  it('puts the screenshot back on Undo and never removes it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    visit(12, 'TC-031');

    await user.click(await screen.findByRole('button', { name: 'Remove TC-031-step-3.png' }));
    await user.click(await screen.findByRole('button', { name: 'Undo' }));

    expect(screen.getByRole('list', { name: 'Evidence for TC-031' })).toHaveTextContent(
      'TC-031-step-3.png',
    );
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(entry(12, 'TC-031')?.evidence).toHaveLength(1);
    vi.useRealTimers();
  });

  it('still removes it when the person leaves the page', async () => {
    const user = userEvent.setup();
    visit(12, 'TC-031');

    await user.click(await screen.findByRole('button', { name: 'Remove TC-031-step-3.png' }));
    window.dispatchEvent(new Event('pagehide'));

    await waitFor(() => expect(entry(12, 'TC-031')?.evidence).toEqual([]));
  });

  it('closes the toast once a tab switch sends the removal, so Undo isn’t offered', async () => {
    const user = userEvent.setup();
    visit(12, 'TC-031');

    await user.click(await screen.findByRole('button', { name: 'Remove TC-031-step-3.png' }));
    expect(await screen.findByRole('button', { name: 'Undo' })).toBeVisible();
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    visibility.mockRestore();

    await waitFor(() => expect(entry(12, 'TC-031')?.evidence).toEqual([]));
    expect(screen.queryByText('TC-031-step-3.png removed')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('keeps a closed run’s screenshots as they are', async () => {
    entry(11, 'TC-001')?.evidence.push({
      id: 'ev-old',
      name: 'TC-001-step-1.png',
      size: 4096,
      type: 'image/png',
      url: null,
    });
    visit(11, 'TC-001');

    expect(await screen.findByText('TC-001-step-1.png')).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Attach/ })).not.toBeInTheDocument();
  });

  it('leaves Evidence out of a closed run’s test with none', async () => {
    visit(11, 'TC-001');
    await screen.findByText('Run 11 is closed.');
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Evidence' })).not.toBeInTheDocument();
    });
  });
});
