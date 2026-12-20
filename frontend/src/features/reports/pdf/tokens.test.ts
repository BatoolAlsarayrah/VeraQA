import { describe, expect, it } from 'vitest';

import { token } from './tokens';

describe('PDF tokens', () => {
  it('reads the light theme values from tokens.css', () => {
    expect(token('ok-fill')).toMatch(/^#[0-9a-f]{6}$/i);
    expect(token('surface')).not.toBe(token('text'));
  });

  it('refuses a token that doesn’t exist', () => {
    expect(() => token('nope')).toThrow('tokens.css has no light value for --nope');
  });
});
