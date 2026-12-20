import { describe, expect, it } from 'vitest';
import { INDUSTRY_KEYS } from '@eds/content-model';
import { THEME_MANIFESTS, getThemeManifest, themeManifestsForIndustry } from '../src/index.ts';
import { LOADABLE_THEME_KEYS, loadTheme } from '../src/load.ts';

describe('theme registry', () => {
  it('lists unique themes and offers the same ones to the manifest list and the loader', () => {
    const keys = THEME_MANIFESTS.map((m) => m.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...LOADABLE_THEME_KEYS].sort()).toEqual([...keys].sort());
  });

  it('has at least two Essential themes for every launch industry', () => {
    for (const industry of INDUSTRY_KEYS) {
      const themes = themeManifestsForIndustry(industry).filter((m) => m.tier === 'essential');
      expect(themes.length, industry).toBeGreaterThanOrEqual(2);
    }
  });

  it('loads each theme with the manifest the registry advertises', async () => {
    for (const manifest of THEME_MANIFESTS) {
      const theme = await loadTheme(manifest.key, manifest.version);
      expect(theme?.manifest).toEqual(manifest);
    }
  });

  it('does not load an unknown theme or a version that is not bundled', async () => {
    expect(await loadTheme('no-such-theme')).toBeUndefined();
    expect(await loadTheme('constructor')).toBeUndefined();
    expect(await loadTheme(THEME_MANIFESTS[0]!.key, '9.9.9')).toBeUndefined();
    expect(getThemeManifest('no-such-theme')).toBeUndefined();
  });
});
