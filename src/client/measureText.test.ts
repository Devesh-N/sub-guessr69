import { describe, expect, it } from 'vitest';
import { measureTextWidth } from './measureText';

describe('measureTextWidth', () => {
  it('returns 0 when the browser cannot measure (no canvas)', () => {
    expect(measureTextWidth('r/AskReddit', '800 32px sans-serif')).toBe(0);
  });
});
