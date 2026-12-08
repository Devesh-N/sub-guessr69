import { useLayoutEffect, useRef } from 'react';
import { fittedFontSize } from './fitText';
import { measureTextWidth } from './measureText';

/**
 * Makes one line of text as large as possible (up to `maxRem`) without
 * overflowing its element. Until it can measure (or where it never can), the
 * element keeps whatever font size its own style gives it.
 */
export const useFittedFontSize = <T extends HTMLElement>(
  text: string,
  maxRem: number
) => {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return;

    const fit = () => {
      const available = element.clientWidth;
      if (available <= 0) return;
      const rootPx =
        Number.parseFloat(
          getComputedStyle(document.documentElement).fontSize
        ) || 16;
      const maxPx = maxRem * rootPx;
      const style = getComputedStyle(element);
      const font = `${style.fontWeight || '800'} ${maxPx}px ${
        style.fontFamily || 'sans-serif'
      }`;
      const size = fittedFontSize(
        maxPx,
        measureTextWidth(text, font),
        available
      );
      if (size !== null) element.style.fontSize = `${size}px`;
    };

    fit();
    // Re-fit once the display font has loaded, and whenever the width changes.
    let active = true;
    if ('fonts' in document) {
      void document.fonts.ready.then(() => {
        if (active) fit();
      });
    }
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(element);

    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [text, maxRem]);

  return ref;
};
