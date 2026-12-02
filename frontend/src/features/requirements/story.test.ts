import { describe, expect, it } from 'vitest';

import type { Requirement } from '@/types';

import { story } from './story';

const now = new Date(2026, 11, 2, 12, 0).getTime();
const hour = 3_600_000;
const batool = { id: 'batool-hani', name: 'Batool Hani' };

const base = {
  addedBy: batool,
  addedAt: new Date(now - hour).toISOString(),
  source: { file: 'SRS_v2.pdf', section: 'Authentication', page: 7 },
  history: [],
  status: 'pending-review',
  decidedBy: null,
  decidedAt: null,
} as unknown as Requirement;

describe('story', () => {
  it('says who added a draft and that nobody has changed or decided it', () => {
    expect(story(base, now)).toBe(
      'Uploaded by Batool Hani 1 hour ago. Not edited. Not approved yet.',
    );
  });

  it('names who accepted the rewrite and who decided', () => {
    expect(
      story(
        {
          ...base,
          source: { file: null, section: null, page: null },
          status: 'approved',
          decidedBy: { id: 'lina-saeed', name: 'Lina Saeed' },
          decidedAt: new Date(now - 30 * 60_000).toISOString(),
          history: [
            {
              at: base.addedAt,
              actor: { type: 'person', ...batool },
              action: 'rewrite-accepted',
              note: null,
            },
          ],
        },
        now,
      ),
    ).toBe(
      'Typed in by Batool Hani 1 hour ago. Edited by Batool Hani (rewrite accepted). Approved by Lina Saeed 30 minutes ago.',
    );
  });
});
