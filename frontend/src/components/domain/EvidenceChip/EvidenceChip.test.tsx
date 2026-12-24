import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { EvidenceChip } from './EvidenceChip';

const file = { id: 'ev-1', name: 'TC-031-step-3.png', size: 253_952, type: 'image/png', url: null };
const imageFile = { ...file, url: 'https://example.test/evidence.png' };
const videoFile = {
  id: 'ev-2',
  name: 'walkthrough.mp4',
  size: 1024,
  type: 'video/mp4',
  url: 'https://example.test/walkthrough.mp4',
};

describe('EvidenceChip', () => {
  it('shows the size beside the name', () => {
    render(<EvidenceChip file={file} />);
    expect(screen.getByText('TC-031-step-3.png')).toBeInTheDocument();
    expect(screen.getByText('248 KB')).toBeInTheDocument();
  });

  it('puts the size and a note under the name when given one', () => {
    render(<EvidenceChip file={file} note="attached in Run 12" />);
    expect(screen.getByText('248 KB, attached in Run 12')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('opens the full-size evidence image in an in-app preview', async () => {
    const user = userEvent.setup();
    render(<EvidenceChip file={imageFile} />);

    await user.click(screen.getByRole('button', { name: 'Preview TC-031-step-3.png' }));

    expect(screen.getByRole('dialog', { name: 'Evidence' })).toHaveAttribute('open');
    expect(screen.getByRole('img', { name: 'TC-031-step-3.png' })).toHaveAttribute(
      'src',
      imageFile.url,
    );
  });

  it('opens an evidence video in the in-app player', async () => {
    const user = userEvent.setup();
    render(<EvidenceChip file={videoFile} />);

    await user.click(screen.getByRole('button', { name: 'Preview walkthrough.mp4' }));

    expect(screen.getByRole('dialog', { name: 'Evidence' })).toHaveAttribute('open');
    expect(screen.getByLabelText('walkthrough.mp4').querySelector('source')).toHaveAttribute(
      'src',
      videoFile.url,
    );
  });

  it('does not delete evidence until the user confirms', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn(() => Promise.resolve());
    render(<EvidenceChip file={file} onRemove={onRemove} confirmRemove />);

    await user.click(screen.getByRole('button', { name: 'Remove TC-031-step-3.png' }));
    expect(onRemove).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: 'Delete evidence?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(onRemove).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Remove TC-031-step-3.png' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete evidence?' })).getByRole('button', {
        name: 'Delete evidence',
      }),
    );
    await waitFor(() => expect(onRemove).toHaveBeenCalledOnce());
  });
});
