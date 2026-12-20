import type { Sql } from '@eds/db';
import { canonicalJson, themeManifest, type ThemeManifest } from '@eds/content-model';

// Keeps the themes and theme_versions tables in step with the theme packages in the repository.
// Themes are code; the database records which versions exist, which are published and which
// version each website is pinned to. Runs as the service role (seed, release script).

export interface SyncReport {
  themesCreated: string[];
  versionsCreated: string[];
  draftVersionsUpdated: string[];
  unchanged: string[];
  published: string[];
}

export interface SyncOptions {
  /**
   * Publish Essential themes that are still drafts. Themes an administrator has unpublished or
   * retired are never republished by a sync. Premium and Exclusive themes always need an
   * administrator and a commercial product.
   */
  publishEssential?: boolean;
}

interface ThemeRow {
  id: string;
  tier: string;
  industry_key: string;
  status: string;
}
interface VersionRow {
  id: string;
  status: string;
  manifest: unknown;
}

export async function syncThemeRegistry(
  tx: Sql,
  manifests: readonly ThemeManifest[],
  options: SyncOptions = {},
): Promise<SyncReport> {
  const report: SyncReport = {
    themesCreated: [], versionsCreated: [], draftVersionsUpdated: [], unchanged: [], published: [],
  };

  for (const input of manifests) {
    const manifest = themeManifest.parse(input);

    let { rows: themes } = await tx.query<ThemeRow>(
      `select t.id, t.tier, i.key as industry_key, t.status
         from public.themes t join public.industries i on i.id = t.industry_id where t.key = $1`,
      [manifest.key],
    );
    if (themes.length === 0) {
      const { rows: industries } = await tx.query<{ id: string }>('select id from public.industries where key = $1', [
        manifest.industry,
      ]);
      if (industries.length === 0) {
        throw new Error(`Industry ${manifest.industry} is missing; seed the reference data before syncing themes`);
      }
      await tx.query(
        `insert into public.themes (key, name, description, industry_id, tier) values ($1, $2, $3, $4, $5)`,
        [manifest.key, manifest.name, manifest.description, industries[0]!.id, manifest.tier],
      );
      report.themesCreated.push(manifest.key);
      themes = (
        await tx.query<ThemeRow>(
          `select t.id, t.tier, i.key as industry_key, t.status
             from public.themes t join public.industries i on i.id = t.industry_id where t.key = $1`,
          [manifest.key],
        )
      ).rows;
    }
    const theme = themes[0]!;
    if (theme.tier !== manifest.tier || theme.industry_key !== manifest.industry) {
      throw new Error(`Theme ${manifest.key} changed tier or industry; release it as a new theme instead`);
    }
    await tx.query('update public.themes set name = $2, description = $3 where id = $1', [
      theme.id, manifest.name, manifest.description,
    ]);

    const { rows: versions } = await tx.query<VersionRow>(
      'select id, status, manifest from public.theme_versions where theme_id = $1 and semver = $2',
      [theme.id, manifest.version],
    );
    let versionId: string;
    let versionStatus: string;
    if (versions.length === 0) {
      const { rows } = await tx.query<{ id: string }>(
        `insert into public.theme_versions (theme_id, semver, engine_version, manifest)
         values ($1, $2, $3, $4::jsonb) returning id`,
        [theme.id, manifest.version, manifest.engineVersion, JSON.stringify(manifest)],
      );
      versionId = rows[0]!.id;
      versionStatus = 'draft';
      report.versionsCreated.push(`${manifest.key}@${manifest.version}`);
    } else {
      const stored = versions[0]!;
      versionId = stored.id;
      versionStatus = stored.status;
      if (canonicalJson(stored.manifest) === canonicalJson(manifest)) {
        report.unchanged.push(`${manifest.key}@${manifest.version}`);
      } else if (stored.status === 'draft') {
        await tx.query('update public.theme_versions set manifest = $2::jsonb where id = $1', [
          stored.id, JSON.stringify(manifest),
        ]);
        report.draftVersionsUpdated.push(`${manifest.key}@${manifest.version}`);
      } else {
        throw new Error(
          `Theme ${manifest.key}@${manifest.version} is already released and its manifest has changed; bump the theme version`,
        );
      }
    }

    if (options.publishEssential && manifest.tier === 'essential') {
      if (theme.status === 'draft') {
        await tx.query(`update public.themes set status = 'published' where id = $1`, [theme.id]);
      }
      if (versionStatus === 'draft' && (theme.status === 'draft' || theme.status === 'published')) {
        await tx.query(`update public.theme_versions set status = 'published' where id = $1`, [versionId]);
        report.published.push(`${manifest.key}@${manifest.version}`);
      }
    }
  }
  return report;
}
