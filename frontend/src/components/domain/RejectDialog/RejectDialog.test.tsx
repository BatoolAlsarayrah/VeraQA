import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { createQueryClient } from '@/lib';

import { RejectDialog } from './RejectDialog';

function wrap(node: ReactNode) {
  return <QueryClientProvider client={createQueryClient()}>{node}</QueryClientProvider>;
}

describe('RejectDialog', () => {
  it('names the item and keeps the reason with it', async () => {
    const reject = vi.fn((reason: string) => Promise.resolve({ id: 'TC-045', reason }));
    const onRejected = vi.fn();
    render(
      wrap(
        <RejectDialog
          id="TC-045"
          noun="test case"
          open
          onClose={vi.fn()}
          reject={reject}
          onRejected={onRejected}
        />,
      ),
    );

    expect(screen.getByRole('dialog', { name: 'Reject TC-045' })).toHaveTextContent(
      'The reason is kept with the test case.',
    );
    await userEvent.type(screen.getByLabelText(/Reason/), 'Step 4 is out of scope.');
    await userEvent.click(screen.getByRole('button', { name: 'Reject test case' }));

    await waitFor(() =>
      expect(onRejected).toHaveBeenCalledWith({ id: 'TC-045', reason: 'Step 4 is out of scope.' }),
    );
  });

  it('closes on Cancel', async () => {
    const onClose = vi.fn();
    render(
      wrap(
        <RejectDialog
          id="TC-045"
          noun="test case"
          open
          onClose={onClose}
          reject={vi.fn()}
          onRejected={vi.fn()}
        />,
      ),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
