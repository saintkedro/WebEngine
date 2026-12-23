import { z } from 'zod';
import { ENGINE_VERSION } from './common.ts';
import { isHexColour } from './colour.ts';
import {
  BUTTON_SHAPES,
  DENSITIES,
  HEADER_STYLES,
  hexColour,
  industryKeySchema,
  keySchema,
} from './settings.ts';
import { isValidVariant, SECTIONS, SECTION_TYPES, type SectionType } from './sections.ts';

// The theme manifest (docs/07 section 2). It is plain data: stored in
// `theme_versions.manifest`, so compatibility reports and the catalogue never need
// to load theme code. The renderer enforces it at render time.

export const THEME_TIERS = ['essential', 'premium', 'exclusive'] as const;
export type ThemeTier = (typeof THEME_TIERS)[number];

export const PALETTE_ROLES = [
  'background',
  'surface',
  'text',
  'muted',
  'primary',
  'accent',
  'border',
] as const;
export type PaletteRole = (typeof PALETTE_ROLES)[number];

export const colourPalette = z.object({
  key: keySchema,
  name: z.string().min(2).max(40),
  colours: z.object({
    background: hexColour,
    surface: hexColour,
    text: hexColour,
    muted: hexColour,
    primary: hexColour,
    accent: hexColour,
    border: hexColour,
  }),
});
export type ColourPalette = z.infer<typeof colourPalette>;

// Font stacks are written into CSS, so only a conservative character set is allowed.
const fontStack = z
  .string()
  .max(300)
  .regex(
    /^[A-Za-z0-9 ,"'-]+$/,
    'Font stacks may only contain letters, numbers, spaces, commas, quotes and hyphens',
  );

export const fontPairing = z.object({
  key: keySchema,
  name: z.string().min(2).max(40),
  heading: fontStack,
  body: fontStack,
});
export type FontPairing = z.infer<typeof fontPairing>;

const sectionSupport = z.object({
  variants: z.array(z.string()).min(1),
  defaultVariant: z.string(),
  /** Used when a section carries a variant this theme does not implement. */
  fallbackVariant: z.string().optional(),
});
export type SectionSupport = z.infer<typeof sectionSupport>;

export const LAYOUT_KINDS = ['home', 'inner', 'landing'] as const;
export type LayoutKind = (typeof LAYOUT_KINDS)[number];

export const themeManifest = z
  .object({
    key: keySchema,
    name: z.string().min(2).max(60),
    description: z.string().min(10).max(300),
    industry: industryKeySchema,
    secondaryIndustries: z.array(industryKeySchema).max(5).default([]),
    tier: z.enum(THEME_TIERS),
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Use semantic versioning, for example 1.0.0'),
    engineVersion: z.number().int().positive(),
    /** Layout shell key per page kind. The default shell is "standard". */
    layouts: z.object({ home: keySchema, inner: keySchema, landing: keySchema }),
    sections: z.partialRecord(
      z.enum(SECTION_TYPES as [SectionType, ...SectionType[]]),
      sectionSupport,
    ),
    palettes: z.array(colourPalette).min(1).max(8),
    defaultPaletteKey: keySchema,
    fontPairings: z.array(fontPairing).min(1).max(4),
    defaultFontPairingKey: keySchema,
    shape: z.object({
      radius: z.enum(['none', 'small', 'medium', 'large']),
      shadow: z.enum(['none', 'soft']),
    }),
    customisation: z.object({
      /** May customers pick their own primary and accent colours (checked for contrast)? */
      customColours: z.boolean(),
      headerStyles: z.array(z.enum(HEADER_STYLES)).min(1),
      defaultHeaderStyle: z.enum(HEADER_STYLES),
      densities: z.array(z.enum(DENSITIES)).min(1),
      defaultDensity: z.enum(DENSITIES),
      buttonShapes: z.array(z.enum(BUTTON_SHAPES)).min(1),
      defaultButtonShape: z.enum(BUTTON_SHAPES),
    }),
    /** Feature keys the theme can display, matched against purchased add-ons. */
    features: z.array(z.string().max(60)).max(30).default([]),
    /** Section types every site on this theme must be able to render. */
    requiredSections: z.array(z.enum(SECTION_TYPES as [SectionType, ...SectionType[]])),
    media: z.object({
      heroRatio: z.string().regex(/^\d+:\d+$/),
      cardRatio: z.string().regex(/^\d+:\d+$/),
      minHeroWidthPx: z.number().int().min(320).max(4000),
    }),
    performance: z.object({
      maxCssBytes: z.number().int().positive(),
      maxJsBytes: z.number().int().nonnegative(),
      maxImagesPerPage: z.number().int().positive(),
    }),
  })
  .superRefine((manifest, ctx) => {
    const issue = (message: string, path: (string | number)[]) =>
      ctx.addIssue({ code: 'custom', message, path });

    if (manifest.engineVersion > ENGINE_VERSION) {
      issue(
        `Needs content model v${manifest.engineVersion}; this platform provides v${ENGINE_VERSION}`,
        ['engineVersion'],
      );
    }

    for (const [type, support] of Object.entries(manifest.sections)) {
      const sectionType = type as SectionType;
      const vocabulary = SECTIONS[sectionType].variants as readonly string[];
      for (const variant of support.variants) {
        if (!isValidVariant(sectionType, variant)) {
          issue(`"${variant}" is not a ${type} variant (${vocabulary.join(', ')})`, [
            'sections',
            type,
            'variants',
          ]);
        }
      }
      if (!support.variants.includes(support.defaultVariant)) {
        issue('defaultVariant must be one of the supported variants', [
          'sections',
          type,
          'defaultVariant',
        ]);
      }
      if (
        support.fallbackVariant !== undefined &&
        !support.variants.includes(support.fallbackVariant)
      ) {
        issue('fallbackVariant must be one of the supported variants', [
          'sections',
          type,
          'fallbackVariant',
        ]);
      }
    }

    for (const required of manifest.requiredSections) {
      if (!manifest.sections[required])
        issue(`Required section ${required} is not supported`, ['requiredSections']);
    }

    const paletteKeys = manifest.palettes.map((p) => p.key);
    if (new Set(paletteKeys).size !== paletteKeys.length)
      issue('Palette keys must be unique', ['palettes']);
    if (!paletteKeys.includes(manifest.defaultPaletteKey))
      issue('Unknown defaultPaletteKey', ['defaultPaletteKey']);
    for (const palette of manifest.palettes) {
      for (const role of PALETTE_ROLES) {
        if (!isHexColour(palette.colours[role]))
          issue(`Palette ${palette.key} has an invalid ${role}`, ['palettes']);
      }
    }

    const fontKeys = manifest.fontPairings.map((f) => f.key);
    if (new Set(fontKeys).size !== fontKeys.length)
      issue('Font pairing keys must be unique', ['fontPairings']);
    if (!fontKeys.includes(manifest.defaultFontPairingKey)) {
      issue('Unknown defaultFontPairingKey', ['defaultFontPairingKey']);
    }

    const c = manifest.customisation;
    if (!c.headerStyles.includes(c.defaultHeaderStyle))
      issue('Default header style not offered', ['customisation']);
    if (!c.densities.includes(c.defaultDensity))
      issue('Default density not offered', ['customisation']);
    if (!c.buttonShapes.includes(c.defaultButtonShape))
      issue('Default button shape not offered', ['customisation']);
  });

export type ThemeManifest = z.output<typeof themeManifest>;

/** The variant a theme will actually render for a section, or null when the type is unsupported. */
export function supportedVariant(
  manifest: ThemeManifest,
  type: SectionType,
  requested: string | null,
): string | null {
  const support = manifest.sections[type];
  if (!support) return null;
  if (requested && support.variants.includes(requested)) return requested;
  if (requested && support.fallbackVariant) return support.fallbackVariant;
  return support.defaultVariant;
}

export function supportsSection(manifest: ThemeManifest, type: SectionType): boolean {
  return Boolean(manifest.sections[type]);
}
