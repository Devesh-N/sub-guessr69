import { describe, expect, it } from 'vitest';
import { nameFontSize, nameSizeCqi } from './fitName';

// Heavy display fonts average well under 0.7em per character, so a name that
// fits at 0.7em per character fits in practice.
const GENEROUS_CHAR_WIDTH_EM = 0.7;

describe('nameSizeCqi', () => {
  it('fits even a 21-character name (the Reddit maximum) on one line', () => {
    const name = 'GrandmasWifiPasswords';
    const shown = `r/${name}`.length;

    expect(
      nameSizeCqi(name) * shown * GENEROUS_CHAR_WIDTH_EM
    ).toBeLessThanOrEqual(100);
  });

  it('fits every length from 1 to 21 characters', () => {
    for (let length = 1; length <= 21; length++) {
      const name = 'W'.repeat(length);
      expect(
        nameSizeCqi(name) * (length + 2) * GENEROUS_CHAR_WIDTH_EM
      ).toBeLessThanOrEqual(100);
    }
  });

  it('gives longer names a smaller size', () => {
    for (let length = 2; length <= 21; length++) {
      expect(nameSizeCqi('a'.repeat(length))).toBeLessThan(
        nameSizeCqi('a'.repeat(length - 1))
      );
    }
  });
});

describe('nameFontSize', () => {
  it('caps the size at the given maximum and otherwise fits the container', () => {
    expect(nameFontSize('AskReddit', 1.875)).toBe(
      `min(1.875rem, ${nameSizeCqi('AskReddit')}cqi)`
    );
  });
});
