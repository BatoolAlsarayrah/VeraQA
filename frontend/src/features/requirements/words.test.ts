import { describe, expect, it } from 'vitest';

import type { Finding } from '@/types';

import { diff, flagged } from './words';

const finding = (n: number, phrase: string | null, resolved = false): Finding => ({
  n,
  kind: 'ambiguous',
  text: 'Say more.',
  phrase,
  related: null,
  resolved,
});

describe('flagged', () => {
  it('marks each phrase once, with every finding about it', () => {
    expect(
      flagged('Users shall be able to reset their password at any time.', [
        finding(1, 'reset their password'),
        finding(2, 'at any time'),
        finding(3, 'At any time'),
        finding(4, null),
      ]),
    ).toEqual([
      { text: 'Users shall be able to ', findings: [] },
      { text: 'reset their password', findings: [1] },
      { text: ' ', findings: [] },
      { text: 'at any time', findings: [2, 3] },
      { text: '.', findings: [] },
    ]);
  });

  it('leaves out resolved findings and words no longer in the text', () => {
    expect(
      flagged('The cart shall update within 1 second.', [
        finding(1, 'quickly'),
        finding(2, 'update', true),
      ]),
    ).toEqual([{ text: 'The cart shall update within 1 second.', findings: [] }]);
  });
});

describe('diff', () => {
  it('shows the words taken out and the words put in', () => {
    expect(
      diff(
        'The cart shall update quickly when an item is added.',
        'The cart shall update within 1 second when an item is added.',
      ),
    ).toEqual([
      { text: 'The cart shall update ', change: 'same' },
      { text: 'quickly', change: 'removed' },
      { text: ' ', change: 'same' },
      { text: 'within 1 second', change: 'added' },
      { text: ' when an item is added.', change: 'same' },
    ]);
  });

  it('keeps a replaced ending in one piece each way', () => {
    expect(
      diff(
        'Users shall be able to reset their password at any time.',
        'Users shall be able to reset their password through an emailed link, except during an active lockout.',
      ),
    ).toEqual([
      { text: 'Users shall be able to reset their password ', change: 'same' },
      { text: 'at any time.', change: 'removed' },
      { text: ' ', change: 'same' },
      {
        text: 'through an emailed link, except during an active lockout.',
        change: 'added',
      },
    ]);
  });
});
