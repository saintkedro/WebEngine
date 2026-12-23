import { z } from 'zod';
import { imageRef } from './common.ts';

// Brand and display settings (docs/07 section 5). Both are stored as JSON on the
// website and treated as untrusted when rendered: see resolveTokens in theme-kit.

export const KEY = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
export const keySchema = z.string().regex(KEY).max(48);
/** Industry keys follow the database convention (lower-case with underscores). */
export const industryKeySchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]*$/)
  .max(48);

export const HEX_COLOUR = /^#[0-9a-fA-F]{6}$/;
export const hexColour = z.string().regex(HEX_COLOUR, 'Use a six-digit hex colour such as #1a73e8');

export const HEADER_STYLES = ['bar', 'centered', 'minimal'] as const;
export const DENSITIES = ['compact', 'comfortable', 'spacious'] as const;
export const BUTTON_SHAPES = ['square', 'rounded', 'pill'] as const;
export type HeaderStyle = (typeof HEADER_STYLES)[number];
export type Density = (typeof DENSITIES)[number];
export type ButtonShape = (typeof BUTTON_SHAPES)[number];

export const brandSettings = z.object({
  logo: imageRef.optional(),
  paletteKey: keySchema.optional(),
  /** Primary (and optional accent) colour chosen by the customer, checked for contrast. */
  customColours: z.object({ primary: hexColour, accent: hexColour.optional() }).optional(),
  fontPairingKey: keySchema.optional(),
});
export type BrandSettings = z.infer<typeof brandSettings>;

export const displaySettings = z.object({
  headerStyle: z.enum(HEADER_STYLES).optional(),
  density: z.enum(DENSITIES).optional(),
  buttonShape: z.enum(BUTTON_SHAPES).optional(),
  /**
   * Sections the current theme cannot render and the customer chose to hide while
   * switching. Kept separate from a section's own `visible` flag, so switching to a
   * theme that supports them brings them back.
   */
  themeHiddenSectionIds: z.array(z.guid()).max(500).default([]),
});
export type DisplaySettings = z.infer<typeof displaySettings>;

/** Parses stored settings, falling back to empty defaults when they are invalid. */
export function readBrandSettings(value: unknown): BrandSettings {
  const parsed = brandSettings.safeParse(value ?? {});
  return parsed.success ? parsed.data : {};
}

export function readDisplaySettings(value: unknown): DisplaySettings {
  const parsed = displaySettings.safeParse(value ?? {});
  return parsed.success ? parsed.data : { themeHiddenSectionIds: [] };
}
