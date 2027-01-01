import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/components/ui';
import { createQueryClient } from '@/lib';

import { DecisionBar } from './DecisionBar';

type Item = { id: string; status: string };

function renderBar(props: Partial<ComponentProps<typeof DecisionBar<Item>>> = {}) {
  const saved = { id: 'SC-009', status: 'approved' };
  const handlers = {
    approve: vi.fn(() => Promise.resolve(saved)),
    reject: vi.fn((reason: string) => Promise.resolve({ ...saved, status: 'rejected', reason })),
    returnToReview: vi.fn(() => Promise.resolve()),
    onDecided: vi.fn(),
    onSkip: vi.fn(),
  };
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <DecisionBar<Item>
          id="SC-009"
          noun="scenario"
          status="pending-review"
          canDecide
          canReturn
          next="SC-004"
          {...handlers}
          {...props}
        />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return handlers;
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => vi.unstubAllGlobals());

describe('DecisionBar', () => {
  it('approves and hands the saved item back', async () => {
    const { approve, onDecided } = renderBar();

    await userEvent.click(screen.getByRole('button', { name: 'Approve scenario' }));

    await waitFor(() =>
      expect(onDecided).toHaveBeenCalledWith({ id: 'SC-009', status: 'approved' }),
    );
    expect(approve).toHaveBeenCalledOnce();
  });

  it('asks for a reason before rejecting', async () => {
    const { reject, onDecided } = renderBar();

    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await userEvent.click(screen.getByRole('button', { name: 'Reject scenario' }));
    expect(reject).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText(/Reason/), 'Belongs to REQ-015.');
    await userEvent.click(screen.getByRole('button', { name: 'Reject scenario' }));

    await waitFor(() => expect(reject).toHaveBeenCalledWith('Belongs to REQ-015.'));
    expect(onDecided).toHaveBeenCalled();
  });

  it('runs an extra action and skips to the next one', async () => {
    const run = vi.fn(() => Promise.resolve());
    const { onSkip } = renderBar({ actions: [{ label: 'Re-analyze', run }] });

    await userEvent.click(screen.getByRole('button', { name: 'Re-analyze' }));
    await userEvent.click(screen.getByRole('button', { name: 'Skip to SC-004' }));

    expect(run).toHaveBeenCalledOnce();
    expect(onSkip).toHaveBeenCalledOnce();
  });

  it('says who it waits on when the person can’t decide', () => {
    renderBar({ canDecide: false });

    expect(
      screen.getByText('Waiting for a project member with approval access to decide.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve scenario' })).not.toBeInTheDocument();
  });

  it('shows the reason and returns a decided item to review', async () => {
    const { returnToReview } = renderBar({
      status: 'rejected',
      decidedBy: { name: 'Batool Hani' },
      rejectionReason: 'Belongs to REQ-015.',
    });

    expect(screen.getByText('Decided by Batool Hani.')).toBeInTheDocument();
    expect(screen.getByText('Belongs to REQ-015.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Return to review' }));
    expect(returnToReview).toHaveBeenCalledOnce();
    expect(await screen.findByText('SC-009 is back in Pending review.')).toBeInTheDocument();
  });

  it('hides Return to review when something approved is built on it', () => {
    renderBar({ status: 'approved', canReturn: false });

    expect(screen.queryByRole('button', { name: 'Return to review' })).not.toBeInTheDocument();
  });
});
