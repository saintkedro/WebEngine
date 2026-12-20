import type { Sql } from '@eds/db';
import { themeManifest, type ThemeManifest } from '@eds/content-model';

export interface CatalogueTheme {
  key: string;
  name: string;
  description: string;
  industryKey: string;
  tier: 'essential' | 'premium' | 'exclusive';
  version: string;
  themeVersionId: string;
  commercialProductId: string | null;
  manifest: ThemeManifest;
}

interface CatalogueRow {
  theme_version_id: string;
  key: string;
  name: string;
  description: string;
  industry_key: string;
  tier: CatalogueTheme['tier'];
  commercial_product_id: string | null;
  semver: string;
  manifest: unknown;
}

function toTheme(row: CatalogueRow): CatalogueTheme | null {
  const manifest = themeManifest.safeParse(row.manifest);
  // A stored manifest that no longer parses is hidden from customers rather than shown broken.
  if (!manifest.success) return null;
  return {
    key: row.key,
    name: row.name,
    description: row.description,
    industryKey: row.industry_key,
    tier: row.tier,
    version: row.semver,
    themeVersionId: row.theme_version_id,
    commercialProductId: row.commercial_product_id,
    manifest: manifest.data,
  };
}

/** Published themes, from the public catalogue view. Safe to call as any actor. */
export async function listPublishedThemes(tx: Sql, filter: { industryKey?: string } = {}): Promise<CatalogueTheme[]> {
  const { rows } = await tx.query<CatalogueRow>(
    `select * from public.public_theme_catalogue
      where ($1::text is null or industry_key = $1) order by industry_key, tier, name`,
    [filter.industryKey ?? null],
  );
  return rows.map(toTheme).filter((theme): theme is CatalogueTheme => theme !== null);
}

export async function getPublishedTheme(tx: Sql, key: string): Promise<CatalogueTheme | null> {
  const { rows } = await tx.query<CatalogueRow>('select * from public.public_theme_catalogue where key = $1', [key]);
  return rows[0] ? toTheme(rows[0]) : null;
}
