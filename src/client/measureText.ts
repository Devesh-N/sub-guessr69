type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

let context: Context2D | null | undefined;

const createContext = (): Context2D | null =>
  typeof OffscreenCanvas === 'undefined'
    ? document.createElement('canvas').getContext('2d')
    : new OffscreenCanvas(1, 1).getContext('2d');

/** Width in px of `text` drawn in the CSS `font`, or 0 if it can't be measured. */
export const measureTextWidth = (text: string, font: string): number => {
  if (context === undefined) context = createContext();
  if (context === null) return 0;
  context.font = font;
  return context.measureText(text).width;
};
