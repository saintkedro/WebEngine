import { AA_TEXT, contrastRatio, normaliseHex, readableOn } from './colour.ts';
import type { ColourPalette, FontPairing, ThemeManifest } from './manifest.ts';
import {
  readBrandSettings,
  readDisplaySettings,
  type BrandSettings,
  type ButtonShape,
  type Density,
  type DisplaySettings,
  type HeaderStyle,
} from './settings.ts';

// Design token resolution (docs/07 section 5). Brand and display settings are
// untrusted JSON written by customers. This is the one place they become CSS: only
// values that pass validation, and only from fixed lookup tables or six-digit hex
// colours, ever reach a style attribute.

export interface ResolvedColours {
  background: string;
  surface: string;
  text: string;
  muted: string;
  primary: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  border: string;
}

export interface ResolvedTheme {
  vars: Record<string, string>;
  colours: ResolvedColours;
  palette: ColourPalette;
  fontPairing: FontPairing;
  headerStyle: HeaderStyle;
  density: Density;
  buttonShape: ButtonShape;
  /** Things the customer asked for that were ignored, with the reason. */
  notes: string[];
}

const RADIUS = { none: '0', small: '4px', medium: '8px', large: '16px' } as const;
const SHADOW = {
  none: 'none',
  soft: '0 1px 2px rgb(0 0 0 / 0.06), 0 4px 14px rgb(0 0 0 / 0.07)',
} as const;
const DENSITY = { compact: '0.8', comfortable: '1', spacious: '1.25' } as const;
const BUTTON_RADIUS = { square: '0', rounded: '0.5rem', pill: '999px' } as const;

export interface ColourIssue {
  field: 'primary' | 'accent';
  message: string;
}

/**
 * Checks a customer's own colours against the palette they sit on. Both are used as
 * text colours (links, headings, eyebrows), so both need AA contrast on the page and
 * surface backgrounds; the text colour that sits on top of them is chosen for them.
 */
export function checkCustomColours(
  palette: ColourPalette,
  colours: { primary: string; accent?: string },
): ColourIssue[] {
  const issues: ColourIssue[] = [];
  for (const field of ['primary', 'accent'] as const) {
    const value = colours[field];
    if (value === undefined) continue;
    // Buttons and bands in this colour carry text in the best of white or near-black.
    if (contrastRatio(readableOn(value), value) < AA_TEXT) {
      issues.push({
        field,
        message: `The ${field} colour is too mid-toned for readable button text. Choose a darker or lighter shade.`,
      });
      continue;
    }
    for (const [name, background] of [
      ['page background', palette.colours.background],
      ['card background', palette.colours.surface],
    ] as const) {
      const ratio = contrastRatio(value, background);
      if (ratio < AA_TEXT) {
        issues.push({
          field,
          message: `The ${field} colour is too light to read on the ${name} (contrast ${ratio.toFixed(1)}:1; at least ${AA_TEXT}:1 is needed). Choose a darker colour.`,
        });
        break;
      }
    }
  }
  return issues;
}

function pickPalette(manifest: ThemeManifest, key: string | undefined): ColourPalette {
  return (
    manifest.palettes.find((p) => p.key === key) ??
    manifest.palettes.find((p) => p.key === manifest.defaultPaletteKey) ??
    manifest.palettes[0]!
  );
}

function pickFonts(manifest: ThemeManifest, key: string | undefined): FontPairing {
  return (
    manifest.fontPairings.find((f) => f.key === key) ??
    manifest.fontPairings.find((f) => f.key === manifest.defaultFontPairingKey) ??
    manifest.fontPairings[0]!
  );
}

function offered<T extends string>(
  offeredValues: readonly T[],
  requested: T | undefined,
  fallback: T,
): T {
  return requested !== undefined && offeredValues.includes(requested) ? requested : fallback;
}

/** Resolves brand and display settings under a theme into CSS custom properties. */
export function resolveTokens(
  manifest: ThemeManifest,
  brandInput: unknown,
  displayInput: unknown,
): ResolvedTheme {
  const brand = readBrandSettings(brandInput);
  const display = readDisplaySettings(displayInput);
  const notes: string[] = [];

  if (
    brand.paletteKey !== undefined &&
    !manifest.palettes.some((p) => p.key === brand.paletteKey)
  ) {
    notes.push(
      `Palette "${brand.paletteKey}" is not offered by this theme; the default palette is used.`,
    );
  }
  const palette = pickPalette(manifest, brand.paletteKey);
  let { primary, accent } = palette.colours;

  if (brand.customColours) {
    if (!manifest.customisation.customColours) {
      notes.push('This theme does not allow custom colours; the palette colours are used.');
    } else {
      const issues = checkCustomColours(palette, brand.customColours);
      if (issues.length > 0) {
        notes.push(...issues.map((i) => i.message));
      } else {
        primary = brand.customColours.primary;
        accent = brand.customColours.accent ?? accent;
      }
    }
  }

  const colours: ResolvedColours = {
    background: normaliseHex(palette.colours.background),
    surface: normaliseHex(palette.colours.surface),
    text: normaliseHex(palette.colours.text),
    muted: normaliseHex(palette.colours.muted),
    primary: normaliseHex(primary),
    onPrimary: readableOn(primary),
    accent: normaliseHex(accent),
    onAccent: readableOn(accent),
    border: normaliseHex(palette.colours.border),
  };

  const fontPairing = pickFonts(manifest, brand.fontPairingKey);
  const c = manifest.customisation;
  const headerStyle = offered(c.headerStyles, display.headerStyle, c.defaultHeaderStyle);
  const density = offered(c.densities, display.density, c.defaultDensity);
  const buttonShape = offered(c.buttonShapes, display.buttonShape, c.defaultButtonShape);

  const vars: Record<string, string> = {
    '--eds-bg': colours.background,
    '--eds-surface': colours.surface,
    '--eds-text': colours.text,
    '--eds-muted': colours.muted,
    '--eds-primary': colours.primary,
    '--eds-on-primary': colours.onPrimary,
    '--eds-accent': colours.accent,
    '--eds-on-accent': colours.onAccent,
    '--eds-border': colours.border,
    '--eds-font-heading': fontPairing.heading,
    '--eds-font-body': fontPairing.body,
    '--eds-radius': RADIUS[manifest.shape.radius],
    '--eds-radius-button': BUTTON_RADIUS[buttonShape],
    '--eds-shadow': SHADOW[manifest.shape.shadow],
    '--eds-density': DENSITY[density],
  };

  return { vars, colours, palette, fontPairing, headerStyle, density, buttonShape, notes };
}

export interface SettingsIssue {
  field: string;
  message: string;
}

/** Validates what a customer wants to save under a theme. Used by the customisation panel and the server. */
export function validateBrandSettings(
  manifest: ThemeManifest,
  brand: BrandSettings,
  display: Partial<DisplaySettings> = {},
): SettingsIssue[] {
  const issues: SettingsIssue[] = [];
  if (
    brand.paletteKey !== undefined &&
    !manifest.palettes.some((p) => p.key === brand.paletteKey)
  ) {
    issues.push({
      field: 'paletteKey',
      message: 'Choose one of the colour palettes this theme offers.',
    });
  }
  if (
    brand.fontPairingKey !== undefined &&
    !manifest.fontPairings.some((f) => f.key === brand.fontPairingKey)
  ) {
    issues.push({
      field: 'fontPairingKey',
      message: 'Choose one of the font pairings this theme offers.',
    });
  }
  if (brand.customColours) {
    if (!manifest.customisation.customColours) {
      issues.push({ field: 'customColours', message: 'This theme does not allow custom colours.' });
    } else {
      const palette = pickPalette(manifest, brand.paletteKey);
      for (const issue of checkCustomColours(palette, brand.customColours)) {
        issues.push({ field: `customColours.${issue.field}`, message: issue.message });
      }
    }
  }
  const c = manifest.customisation;
  if (display.headerStyle !== undefined && !c.headerStyles.includes(display.headerStyle)) {
    issues.push({ field: 'headerStyle', message: 'This theme does not offer that header style.' });
  }
  if (display.density !== undefined && !c.densities.includes(display.density)) {
    issues.push({ field: 'density', message: 'This theme does not offer that spacing.' });
  }
  if (display.buttonShape !== undefined && !c.buttonShapes.includes(display.buttonShape)) {
    issues.push({ field: 'buttonShape', message: 'This theme does not offer that button shape.' });
  }
  return issues;
}

export interface ConvertedSettings {
  brand: BrandSettings;
  display: DisplaySettings;
  notes: string[];
}

/**
 * Carries a website's brand and display settings over to another theme (docs/07 7.1):
 * the logo always survives; a palette, font pairing or option the new theme does not
 * offer falls back to the new theme's default, and the customer is told.
 */
export function convertSettingsForTheme(
  target: ThemeManifest,
  brandInput: unknown,
  displayInput: unknown,
): ConvertedSettings {
  const brand = readBrandSettings(brandInput);
  const display = readDisplaySettings(displayInput);
  const notes: string[] = [];
  const next: BrandSettings = {};
  if (brand.logo) next.logo = brand.logo;

  if (brand.paletteKey !== undefined) {
    if (target.palettes.some((p) => p.key === brand.paletteKey)) next.paletteKey = brand.paletteKey;
    else
      notes.push(
        `The palette "${brand.paletteKey}" is not offered by ${target.name}; its default palette is used.`,
      );
  }
  if (brand.fontPairingKey !== undefined) {
    if (target.fontPairings.some((f) => f.key === brand.fontPairingKey))
      next.fontPairingKey = brand.fontPairingKey;
    else
      notes.push(
        `The font pairing "${brand.fontPairingKey}" is not offered by ${target.name}; its default is used.`,
      );
  }
  if (brand.customColours) {
    const palette = pickPalette(target, next.paletteKey);
    if (!target.customisation.customColours) {
      notes.push(
        `${target.name} does not allow custom colours; your colours were not carried over.`,
      );
    } else if (checkCustomColours(palette, brand.customColours).length > 0) {
      notes.push(
        `Your custom colours are not readable enough on ${target.name}; its palette colours are used.`,
      );
    } else {
      next.customColours = brand.customColours;
    }
  }

  const c = target.customisation;
  const nextDisplay: DisplaySettings = { themeHiddenSectionIds: display.themeHiddenSectionIds };
  if (display.headerStyle !== undefined) {
    if (c.headerStyles.includes(display.headerStyle)) nextDisplay.headerStyle = display.headerStyle;
    else
      notes.push(
        `${target.name} does not offer the "${display.headerStyle}" header; its default is used.`,
      );
  }
  if (display.density !== undefined) {
    if (c.densities.includes(display.density)) nextDisplay.density = display.density;
    else
      notes.push(
        `${target.name} does not offer "${display.density}" spacing; its default is used.`,
      );
  }
  if (display.buttonShape !== undefined) {
    if (c.buttonShapes.includes(display.buttonShape)) nextDisplay.buttonShape = display.buttonShape;
    else
      notes.push(
        `${target.name} does not offer "${display.buttonShape}" buttons; its default is used.`,
      );
  }
  return { brand: next, display: nextDisplay, notes };
}
