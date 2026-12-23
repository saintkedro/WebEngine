import { ENGINE_VERSION } from './common.ts';
import { requiredSectionTypes, isIndustryKey } from './blueprints.ts';
import type {
  ColourPalette,
  FontPairing,
  SectionSupport,
  ThemeManifest,
  ThemeTier,
} from './manifest.ts';
import { themeManifest } from './manifest.ts';
import { SECTIONS, sectionTypesForIndustry, type SectionType } from './sections.ts';
import type { ButtonShape, Density, HeaderStyle } from './settings.ts';

// Helper for theme packages. A theme declares what makes it distinctive (palettes,
// fonts, shape, the variants it implements) and gets a complete, validated manifest:
// every section type of its industry, plus the core, catalogue and landing sections.

export interface ManifestInput {
  key: string;
  name: string;
  description: string;
  industry: string;
  secondaryIndustries?: string[];
  tier?: ThemeTier;
  version?: string;
  palettes: ColourPalette[];
  fontPairings: FontPairing[];
  shape: ThemeManifest['shape'];
  customisation?: Partial<{
    customColours: boolean;
    headerStyles: HeaderStyle[];
    defaultHeaderStyle: HeaderStyle;
    densities: Density[];
    defaultDensity: Density;
    buttonShapes: ButtonShape[];
    defaultButtonShape: ButtonShape;
  }>;
  /** Variants this theme does NOT implement, per section type. The rest are supported. */
  withoutVariants?: Partial<Record<SectionType, string[]>>;
  /** The variant a section gets when it has none, or when its own is not supported. */
  defaultVariants?: Partial<Record<SectionType, string>>;
  features?: string[];
  media?: Partial<ThemeManifest['media']>;
}

export function createManifest(input: ManifestInput): ThemeManifest {
  const sections: Partial<Record<SectionType, SectionSupport>> = {};
  const industryTypes = isIndustryKey(input.industry)
    ? sectionTypesForIndustry(input.industry)
    : sectionTypesForIndustry('none');

  for (const type of industryTypes) {
    const excluded = new Set(input.withoutVariants?.[type] ?? []);
    const variants = (SECTIONS[type].variants as readonly string[]).filter((v) => !excluded.has(v));
    if (variants.length === 0)
      throw new Error(`Theme ${input.key} excludes every variant of ${type}`);
    const wanted = input.defaultVariants?.[type];
    const defaultVariant = wanted && variants.includes(wanted) ? wanted : variants[0]!;
    sections[type] = { variants, defaultVariant, fallbackVariant: defaultVariant };
  }

  const c = input.customisation ?? {};
  const headerStyles = c.headerStyles ?? ['bar', 'centered'];
  const densities = c.densities ?? ['comfortable', 'spacious'];
  const buttonShapes = c.buttonShapes ?? ['rounded', 'square'];

  return themeManifest.parse({
    key: input.key,
    name: input.name,
    description: input.description,
    industry: input.industry,
    secondaryIndustries: input.secondaryIndustries ?? [],
    tier: input.tier ?? 'essential',
    version: input.version ?? '1.0.0',
    engineVersion: ENGINE_VERSION,
    layouts: { home: 'standard', inner: 'standard', landing: 'standard' },
    sections,
    palettes: input.palettes,
    defaultPaletteKey: input.palettes[0]!.key,
    fontPairings: input.fontPairings,
    defaultFontPairingKey: input.fontPairings[0]!.key,
    shape: input.shape,
    customisation: {
      customColours: c.customColours ?? true,
      headerStyles,
      defaultHeaderStyle: c.defaultHeaderStyle ?? headerStyles[0],
      densities,
      defaultDensity: c.defaultDensity ?? densities[0],
      buttonShapes,
      defaultButtonShape: c.defaultButtonShape ?? buttonShapes[0],
    },
    features: input.features ?? ['whatsapp_cta', 'enquiry_forms'],
    requiredSections: isIndustryKey(input.industry) ? requiredSectionTypes(input.industry) : [],
    media: { heroRatio: '16:9', cardRatio: '4:3', minHeroWidthPx: 1200, ...input.media },
    performance: { maxCssBytes: 60_000, maxJsBytes: 0, maxImagesPerPage: 40 },
  });
}
