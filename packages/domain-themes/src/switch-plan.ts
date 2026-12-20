import {
  convertSettingsForTheme,
  isSectionType,
  supportsSection,
  type BrandSettings,
  type DisplaySettings,
  type ThemeManifest,
} from '@eds/content-model';

// Theme switching (docs/07 section 7), as a pure planner. The plan is what the customer reviews
// before applying and what the server applies, so what they were shown and what changes cannot
// drift apart. A switch never changes content: it changes only the theme version, brand and
// display settings, section variants (with the displaced variant remembered) and which
// unsupported sections are hidden under the new theme.

export interface VariantMemory {
  /** The variant the customer originally had. */
  variant: string;
  /** The theme that could not show it. */
  theme: string;
}

export interface SwitchSection {
  id: string;
  type: string;
  variant: string | null;
  variantHistory: VariantMemory[];
  visible: boolean;
  required: boolean;
}

export interface SwitchPlanInput {
  current: ThemeManifest | null;
  target: ThemeManifest;
  targetPublished: boolean;
  /** Whether the business may use the target theme (Essential, or entitled). */
  entitled: boolean;
  sections: SwitchSection[];
  brand: unknown;
  display: unknown;
}

export interface VariantChange {
  sectionId: string;
  type: string;
  from: string | null;
  to: string | null;
  reason: 'unsupported_variant' | 'restored';
  /** What to store in variant_history afterwards. */
  history: VariantMemory[];
}

export interface SwitchPlan {
  /** A preview is always possible; applying needs `canApply`. */
  canApply: boolean;
  blockers: string[];
  warnings: string[];
  requiresPurchase: boolean;
  variantChanges: VariantChange[];
  /** The complete list of section ids to hide under the target theme. Replaces the stored list. */
  themeHiddenSectionIds: string[];
  newlyHiddenSectionIds: string[];
  restoredSectionIds: string[];
  brand: BrandSettings;
  display: DisplaySettings;
  notes: string[];
}

export function planThemeSwitch(input: SwitchPlanInput): SwitchPlan {
  const { target } = input;
  const blockers: string[] = [];
  const warnings: string[] = [];

  if (!input.targetPublished) blockers.push(`${target.name} is not available.`);
  if (input.current && input.current.key === target.key && input.current.version === target.version) {
    blockers.push(`Your website already uses ${target.name}.`);
  }
  if (input.current && input.current.industry !== target.industry && !target.secondaryIndustries.includes(input.current.industry)) {
    warnings.push(
      `${target.name} is designed for a different kind of business, so some of your sections may not be supported.`,
    );
  }
  const requiresPurchase = target.tier !== 'essential' && !input.entitled;
  if (requiresPurchase) blockers.push(`${target.name} needs to be purchased before it can be applied.`);

  const variantChanges: VariantChange[] = [];
  const hidden: string[] = [];

  for (const section of input.sections) {
    if (!isSectionType(section.type) || !supportsSection(target, section.type)) {
      hidden.push(section.id);
      if (section.required) {
        blockers.push(`${target.name} cannot show the required "${section.type.replaceAll('_', ' ')}" section.`);
      }
      continue;
    }
    const supported = target.sections[section.type]!.variants;
    const remembered = section.variantHistory.at(-1);

    if (remembered) {
      // The stored variant is only a fallback for an earlier theme; the customer's own choice is remembered.
      if (supported.includes(remembered.variant)) {
        variantChanges.push({
          sectionId: section.id, type: section.type, from: section.variant, to: remembered.variant,
          reason: 'restored', history: [],
        });
      }
      continue;
    }
    if (section.variant !== null && !supported.includes(section.variant)) {
      variantChanges.push({
        sectionId: section.id, type: section.type, from: section.variant, to: null,
        reason: 'unsupported_variant',
        history: [{ variant: section.variant, theme: target.key }],
      });
    }
  }

  const previouslyHidden = new Set(readHidden(input.display));
  const newlyHidden = hidden.filter((id) => !previouslyHidden.has(id));
  const hiddenSet = new Set(hidden);
  const restored = [...previouslyHidden].filter((id) => !hiddenSet.has(id));

  const visibleHidden = input.sections.filter((s) => hiddenSet.has(s.id) && s.visible).length;
  if (visibleHidden > 0) {
    warnings.push(
      `${visibleHidden} section${visibleHidden === 1 ? '' : 's'} will be hidden because ${target.name} cannot show ${visibleHidden === 1 ? 'it' : 'them'}. Nothing is deleted.`,
    );
  }
  const displaced = variantChanges.filter((c) => c.reason === 'unsupported_variant').length;
  if (displaced > 0) {
    warnings.push(
      `${displaced} section${displaced === 1 ? '' : 's'} will use ${target.name}'s default layout. Your choice is remembered if you switch back.`,
    );
  }

  const converted = convertSettingsForTheme(target, input.brand, input.display);
  const themeHiddenSectionIds = [...hidden].sort();
  converted.display.themeHiddenSectionIds = themeHiddenSectionIds;

  return {
    canApply: blockers.length === 0,
    blockers,
    warnings: [...warnings, ...converted.notes],
    requiresPurchase,
    variantChanges,
    themeHiddenSectionIds,
    newlyHiddenSectionIds: newlyHidden,
    restoredSectionIds: restored,
    brand: converted.brand,
    display: converted.display,
    notes: converted.notes,
  };
}

function readHidden(display: unknown): string[] {
  const value = (display as { themeHiddenSectionIds?: unknown } | null)?.themeHiddenSectionIds;
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}