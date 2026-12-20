import type { ThemeManifest } from '@eds/content-model';
import { manifest as eduCampus } from '@eds/theme-edu-campus/manifest';
import { manifest as eduScholar } from '@eds/theme-edu-scholar/manifest';
import { manifest as estateHaven } from '@eds/theme-estate-haven/manifest';
import { manifest as estateLandmark } from '@eds/theme-estate-landmark/manifest';
import { manifest as foodFresh } from '@eds/theme-food-fresh/manifest';
import { manifest as foodHearth } from '@eds/theme-food-hearth/manifest';
import { manifest as hospitalityCoast } from '@eds/theme-hospitality-coast/manifest';
import { manifest as hospitalityRetreat } from '@eds/theme-hospitality-retreat/manifest';
import { manifest as retailAtelier } from '@eds/theme-retail-atelier/manifest';
import { manifest as retailMarket } from '@eds/theme-retail-market/manifest';
import { manifest as servicesClarity } from '@eds/theme-services-clarity/manifest';
import { manifest as servicesCounsel } from '@eds/theme-services-counsel/manifest';

// Manifests only: no React and no theme CSS, so the catalogue, the registry sync and the seed
// CLI can read every theme cheaply. Rendering code is loaded on demand from './load'.
// Adding a theme means adding it here and in load.ts; the registry test fails if they diverge.

export const THEME_MANIFESTS: readonly ThemeManifest[] = [
  eduCampus,
  eduScholar,
  estateHaven,
  estateLandmark,
  foodFresh,
  foodHearth,
  hospitalityCoast,
  hospitalityRetreat,
  retailAtelier,
  retailMarket,
  servicesClarity,
  servicesCounsel,
];

export function getThemeManifest(key: string): ThemeManifest | undefined {
  return THEME_MANIFESTS.find((manifest) => manifest.key === key);
}

export function themeManifestsForIndustry(industry: string): readonly ThemeManifest[] {
  return THEME_MANIFESTS.filter((manifest) => manifest.industry === industry);
}
