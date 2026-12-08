import { describe, expect, it } from 'vitest';
import { fittedFontSize } from './fitText';

describe('fittedFontSize', () => {
  it('uses the maximum size when the text already fits', () => {
    expect(fittedFontSize(32, 200, 300)).toBe(32);
  });

  it('shrinks text that is too wide so it fits the available width', () => {
    const size = fittedFontSize(32, 600, 300);

    expect(size).not.toBeNull();
    if (size === null) return;
    // Width scales with font size: the text must now fit.
    expect((600 * size) / 32).toBeLessThanOrEqual(300);
    // ...without wasting much space.
    expect((600 * size) / 32).toBeGreaterThan(300 * 0.9);
  });

  it('never grows text past the maximum', () => {
    expect(fittedFontSize(32, 10, 1000)).toBe(32);
  });

  it.each([
    ['no text width', 0, 300],
    ['no available width', 600, 0],
    ['nonsense measurements', Number.NaN, 300],
  ])('returns null when it cannot measure (%s)', (_label, text, available) => {
    expect(fittedFontSize(32, text, available)).toBeNull();
  });
});
