// Colour maths for brand customisation (docs/07 section 5). Customers may only
// choose colours that keep text readable, so every combination is checked against
// the WCAG 2.2 contrast ratios before it can reach a page.

const HEX = /^#[0-9a-fA-F]{6}$/;

export function isHexColour(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value);
}

export function normaliseHex(value: string): string {
  if (!isHexColour(value)) throw new Error(`Not a six-digit hex colour: ${value}`);
  return value.toLowerCase();
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = normaliseHex(hex).slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Minimum contrast for normal-size text (WCAG AA). */
export const AA_TEXT = 4.5;
/** Minimum contrast for large text and interface components (WCAG AA). */
export const AA_LARGE = 3;

const NEAR_BLACK = '#111111';
const WHITE = '#ffffff';

/** The text colour (near-black or white) that reads best on a background. */
export function readableOn(background: string): string {
  return contrastRatio(background, WHITE) >= contrastRatio(background, NEAR_BLACK)
    ? WHITE
    : NEAR_BLACK;
}
