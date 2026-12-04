import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ToastProvider } from '@/components/ui';

import { ApproveAll } from './ApproveAll';

function renderButton(count: number, onConfirm = vi.fn(() => Promise.resolve())) {
  render(
    <ToastProvider>
      <ApproveAll
        label="Approve all pending"
        count={count}
        noun="scenario"
        details="Both are AI drafts."
        onConfirm={onConfirm}
      />
    </ToastProvider>,
  );
  return onConfirm;
}

describe('ApproveAll', () => {
  it('confirms before approving', async () => {
    const onConfirm = renderButton(2);

    await userEvent.click(screen.getByRole('button', { name: 'Approve all pending' }));
    const dialog = screen.getByRole('dialog', { name: 'Approve 2 scenarios?' });
    expect(dialog).toHaveTextContent('Both are AI drafts.');

    await userEvent.click(screen.getByRole('button', { name: 'Approve 2' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledOnce());
  });

  it('shows the error in a toast when approving fails', async () => {
    renderButton(
      2,
      vi.fn(() => Promise.reject(new Error('Something went wrong.'))),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Approve all pending' }));
    await userEvent.click(screen.getByRole('button', { name: 'Approve 2' }));

    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('is hidden when nothing qualifies', () => {
    renderButton(0);

    expect(screen.queryByRole('button', { name: 'Approve all pending' })).not.toBeInTheDocument();
  });
});
