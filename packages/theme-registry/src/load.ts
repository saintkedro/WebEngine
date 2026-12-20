import type { ThemeDefinition } from '@eds/theme-kit';

// Loads a theme's renderer code on demand. A theme is pinned by (key, version): the version a
// website stores must equal the version bundled here, otherwise the site cannot render and the
// caller must treat that as a platform error rather than falling back silently.

const LOADERS: Readonly<Record<string, () => Promise<ThemeDefinition>>> = {
  'edu-campus': () => import('@eds/theme-edu-campus').then((m) => m.theme),
  'edu-scholar': () => import('@eds/theme-edu-scholar').then((m) => m.theme),
  'estate-haven': () => import('@eds/theme-estate-haven').then((m) => m.theme),
  'estate-landmark': () => import('@eds/theme-estate-landmark').then((m) => m.theme),
  'food-fresh': () => import('@eds/theme-food-fresh').then((m) => m.theme),
  'food-hearth': () => import('@eds/theme-food-hearth').then((m) => m.theme),
  'hospitality-coast': () => import('@eds/theme-hospitality-coast').then((m) => m.theme),
  'hospitality-retreat': () => import('@eds/theme-hospitality-retreat').then((m) => m.theme),
  'retail-atelier': () => import('@eds/theme-retail-atelier').then((m) => m.theme),
  'retail-market': () => import('@eds/theme-retail-market').then((m) => m.theme),
  'services-clarity': () => import('@eds/theme-services-clarity').then((m) => m.theme),
  'services-counsel': () => import('@eds/theme-services-counsel').then((m) => m.theme),
};

export const LOADABLE_THEME_KEYS: readonly string[] = Object.keys(LOADERS);

export async function loadTheme(key: string, version?: string): Promise<ThemeDefinition | undefined> {
  const loader = Object.hasOwn(LOADERS, key) ? LOADERS[key] : undefined;
  if (!loader) return undefined;
  const theme = await loader();
  if (version !== undefined && theme.manifest.version !== version) return undefined;
  return theme;
}
