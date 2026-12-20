import type { Sql } from '@eds/db';
import { assertCanEditWebsite, readManifest, WebsiteError } from '@eds/domain-content';
import { planThemeSwitch, type SwitchPlan, type SwitchSection, type VariantMemory } from './switch-plan.ts';
import { getPublishedTheme } from './catalogue.ts';

export interface ThemeSwitchRequest {
  businessId: string;
  themeKey: string;
  requestedBy: string;
}

interface WebsiteRow {
  id: string;
  brand_settings: unknown;
  display_settings: unknown;
  current_manifest: unknown;
}

async function loadSwitchState(tx: Sql, businessId: string, lock: boolean) {
  const { rows: websites } = await tx.query<WebsiteRow>(
    `select w.id, w.brand_settings, w.display_settings, tv.manifest as current_manifest
       from public.websites w join public.theme_versions tv on tv.id = w.theme_version_id
      where w.business_id = $1 ${lock ? 'for update of w' : ''}`,
    [businessId],
  );
  const website = websites[0];
  if (!website) throw new WebsiteError('not_found', 'This business has no website yet.');

  const { rows } = await tx.query<{
    id: string; section_type: string; variant: string | null; variant_history: unknown; visible: boolean; required: boolean;
  }>(
    `select id, section_type, variant, variant_history, visible, required
       from public.page_sections where website_id = $1 order by id`,
    [website.id],
  );
  const sections: SwitchSection[] = rows.map((row) => ({
    id: row.id,
    type: row.section_type,
    variant: row.variant,
    variantHistory: Array.isArray(row.variant_history) ? (row.variant_history as VariantMemory[]) : [],
    visible: row.visible,
    required: row.required,
  }));
  return { website, sections };
}

async function isEntitled(tx: Sql, businessId: string, themeKey: string, tier: string): Promise<boolean> {
  if (tier === 'essential') return true;
  const { rows } = await tx.query<{ value: { enabled?: boolean } | null }>(
    `select private.effective_entitlement($1, $2) as value`,
    [businessId, `theme:${themeKey}`],
  );
  return rows[0]?.value?.enabled === true;
}

/** What switching would do, without changing anything. Needs only edit permission. */
export async function previewThemeSwitch(tx: Sql, request: ThemeSwitchRequest): Promise<SwitchPlan> {
  await assertCanEditWebsite(tx, request.businessId, request.requestedBy);
  const target = await getPublishedTheme(tx, request.themeKey);
  if (!target) throw new WebsiteError('unavailable', 'That theme is not available.');
  const { website, sections } = await loadSwitchState(tx, request.businessId, false);
  return planThemeSwitch({
    current: readManifest(website.current_manifest),
    target: target.manifest,
    targetPublished: true,
    entitled: await isEntitled(tx, request.businessId, target.key, target.tier),
    sections,
    brand: website.brand_settings,
    display: website.display_settings,
  });
}

/**
 * Applies a theme switch. Writes only the website's theme version, brand and display settings
 * and section variants; page and section content is never touched. A paid theme is applied only
 * if the business holds its entitlement, which exists only after a verified payment.
 */
export async function applyThemeSwitch(tx: Sql, request: ThemeSwitchRequest): Promise<SwitchPlan> {
  await assertCanEditWebsite(tx, request.businessId, request.requestedBy);
  const target = await getPublishedTheme(tx, request.themeKey);
  if (!target) throw new WebsiteError('unavailable', 'That theme is not available.');

  const { website, sections } = await loadSwitchState(tx, request.businessId, true);
  const plan = planThemeSwitch({
    current: readManifest(website.current_manifest),
    target: target.manifest,
    targetPublished: true,
    entitled: await isEntitled(tx, request.businessId, target.key, target.tier),
    sections,
    brand: website.brand_settings,
    display: website.display_settings,
  });
  if (!plan.canApply) {
    throw new WebsiteError(plan.requiresPurchase ? 'forbidden' : 'conflict', plan.blockers.join(' '));
  }

  for (const change of plan.variantChanges) {
    await tx.query(
      `update public.page_sections set variant = $2, variant_history = $3::jsonb where id = $1 and website_id = $4`,
      [change.sectionId, change.to, JSON.stringify(change.history), website.id],
    );
  }
  await tx.query(
    `update public.websites set theme_version_id = $2, brand_settings = $3::jsonb, display_settings = $4::jsonb
      where id = $1`,
    [website.id, target.themeVersionId, JSON.stringify(plan.brand), JSON.stringify(plan.display)],
  );
  await tx.query(`select private.log_audit('website.theme_switched', $1, 'website', $2, $3::jsonb, $4::jsonb)`, [
    request.businessId,
    website.id,
    JSON.stringify({ theme: readManifest(website.current_manifest).key }),
    JSON.stringify({
      theme: target.key,
      version: target.version,
      requestedBy: request.requestedBy,
      variantChanges: plan.variantChanges.length,
      hiddenSections: plan.themeHiddenSectionIds.length,
    }),
  ]);
  return plan;
}
