// Average glyph width of a heavy font, in em. Deliberately generous (wide
// capitals like W and M) so the name never spills over.
const CHAR_WIDTH_EM = 0.72;

/**
 * Font size, in container-width units (cqi), at which "r/<name>" exactly fills
 * the container on one line.
 */
export const nameSizeCqi = (name: string): number =>
  Math.floor((100 / ((name.length + 2) * CHAR_WIDTH_EM)) * 100) / 100;

/** CSS font-size: as large as `maxRem`, shrunk to fit long names on one line. */
export const nameFontSize = (name: string, maxRem: number): string =>
  `min(${maxRem}rem, ${nameSizeCqi(name)}cqi)`;
