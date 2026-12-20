import 'server-only';
import { BLUEPRINTS, isIndustryKey, type ThemeManifest } from '@eds/content-model';
import { listPublishedThemes } from '@eds/domain-themes';
import { THEME_MANIFESTS } from '@eds/theme-registry';
import { loadTheme } from '@eds/theme-registry/load';
import type { ThemeDefinition } from '@eds/theme-kit';
import { isDatabaseConfigured, runAs } from './db.server.ts';
import { isProduction } from './env.ts';

// The theme catalogue as visitors and customers see it. The database decides which themes are
// published. Without a database (local development only) the bundled themes are listed, and the
// page says so: the bundled list is never presented as the published catalogue.

export interface CatalogueEntry {
  key: string;
  name: string;
  description: string;
  industryKey: string;
  tier: 'essential' | 'premium' | 'exclusive';
  version: string;
  manifest: ThemeManifest;
}

export interface Catalogue {
  themes: CatalogueEntry[];
  /** 'bundled' means the database was not used: development only. */
  source: 'database' | 'bundled' | 'unavailable';
}

const fromManifest = (manifest: ThemeManifest): CatalogueEntry => ({
  key: manifest.key,
  name: manifest.name,
  description: manifest.description,
  industryKey: manifest.industry,
  tier: manifest.tier,
  version: manifest.version,
  manifest,
});

export async function loadCatalogue(): Promise<Catalogue> {
  if (isDatabaseConfigured()) {
    try {
      const themes = await runAs({ kind: 'anonymous' }, (tx) => listPublishedThemes(tx));
      return { source: 'database', themes: themes.map((t) => ({ ...t, industryKey: t.industryKey, manifest: t.manifest })) };
    } catch {
      if (isProduction()) return { source: 'unavailable', themes: [] };
    }
  } else if (isProduction()) {
    return { source: 'unavailable', themes: [] };
  }
  return { source: 'bundled', themes: THEME_MANIFESTS.map(fromManifest) };
}

export async function loadCatalogueEntry(key: string): Promise<{ entry: CatalogueEntry; source: Catalogue['source'] } | null> {
  const catalogue = await loadCatalogue();
  const entry = catalogue.themes.find((t) => t.key === key);
  return entry ? { entry, source: catalogue.source } : null;
}

/** The renderer for a catalogue entry, at exactly the version the catalogue advertises. */
export function loadRenderer(entry: Pick<CatalogueEntry, 'key' | 'version'>): Promise<ThemeDefinition | undefined> {
  return loadTheme(entry.key, entry.version);
}

export function industryLabel(industryKey: string): string {
  return isIndustryKey(industryKey) ? BLUEPRINTS[industryKey].name : industryKey;
}
