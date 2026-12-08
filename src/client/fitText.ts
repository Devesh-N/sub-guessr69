// Leave a sliver of room so rounding and kerning never push text over the edge.
const SAFETY = 0.97;

/**
 * The font size (px) at which text measured `textWidthAtMax` px wide at
 * `maxPx` fits into `availableWidth` px. Never larger than `maxPx`. Returns
 * null when either width is unknown (for example, no layout yet).
 */
export const fittedFontSize = (
  maxPx: number,
  textWidthAtMax: number,
  availableWidth: number
): number | null => {
  if (!(textWidthAtMax > 0) || !(availableWidth > 0)) return null;
  if (textWidthAtMax <= availableWidth) return maxPx;
  return (
    Math.floor(((maxPx * availableWidth * SAFETY) / textWidthAtMax) * 10) / 10
  );
};
