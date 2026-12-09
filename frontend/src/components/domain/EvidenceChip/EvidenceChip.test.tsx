import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EvidenceChip } from './EvidenceChip';

const file = { id: 'ev-1', name: 'TC-031-step-3.png', size: 253_952, type: 'image/png', url: null };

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
});
