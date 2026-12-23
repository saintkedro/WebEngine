import { createHash } from 'node:crypto';
import type { Sql } from '@eds/db';
import {
  EMPTY_CATALOGUE,
  canonicalJson,
  draftPagesFor,
  isIndustryKey,
  parseSectionContent,
  themeManifest,
  type PageKind,
  type RenderablePage,
  type RenderableSite,
  type ThemeManifest,
} from '@eds/content-model';

// The website content service (docs/04, docs/07, ADR-0007). Customers have no direct write access
// to website tables in this phase: these functions run as the service role after checking the
// caller's membership themselves, and every write is a deliberate, narrow operation.

export class WebsiteError extends Error {
  override name = 'WebsiteError';
  readonly code: 'forbidden' | 'not_found' | 'conflict' | 'invalid' | 'unavailable';
  constructor(code: WebsiteError['code'], message: string) {
    super(message);
    this.code = code;
  }
}

/** Throws unless the user is an accepted owner or editor of the business. */
export async function assertCanEditWebsite(tx: Sql, businessId: string, userId: string): Promise<void> {
  const { rows } = await tx.query(
    `select 1 from public.business_memberships
      where business_id = $1 and user_id = $2 and accepted_at is not null and role in ('owner', 'editor')`,
    [businessId, userId],
  );
  if (rows.length === 0) throw new WebsiteError('forbidden', 'You do not have permission to change this website.');
}

export interface PublishedThemeRow {
  theme_id: string;
  theme_version_id: string;
  key: string;
  name: string;
  description: string;
  industry_key: string;
  tier: 'essential' | 'premium' | 'exclusive';
  commercial_product_id: string | null;
  semver: string;
  manifest: unknown;
}

/** Parses a stored manifest. A stored manifest that no longer parses is a platform error, not a customer one. */
export function readManifest(value: unknown): ThemeManifest {
  const parsed = themeManifest.safeParse(value);
  if (!parsed.success) throw new WebsiteError('unavailable', 'This theme is temporarily unavailable.');
  return parsed.data;
}

export interface CreateDraftWebsiteInput {
  businessId: string;
  requestedBy: string;
  /** Defaults to the first published Essential theme for the business's industry. */
  themeKey?: string;
}

export interface CreatedWebsite {
  websiteId: string;
  themeKey: string;
  pages: number;
  sections: number;
}

/**
 * Creates the draft website for a business from its industry blueprint. The draft holds starter
 * text only: every section is unapproved, so nothing can be published until the customer has
 * reviewed it (publication is a later phase).
 */
export async function createDraftWebsite(tx: Sql, input: CreateDraftWebsiteInput): Promise<CreatedWebsite> {
  await assertCanEditWebsite(tx, input.businessId, input.requestedBy);
  return insertDraftWebsite(tx, input, {});
}

/** Throws unless the user is active EDS staff with at least the operator role. */
export async function assertCanProvision(tx: Sql, userId: string): Promise<void> {
  const { rows } = await tx.query(
    `select 1 from public.staff_profiles where user_id = $1 and active and role >= 'operator'`,
    [userId],
  );
  if (rows.length === 0) throw new WebsiteError('forbidden', 'Only EDS staff can set up a starter website.');
}

export interface CreateStarterWebsiteInput {
  businessId: string;
  /** The staff member provisioning the business. */
  requestedBy: string;
  themeKey: string;
  /** One of the theme's palettes; the theme default when omitted. */
  paletteKey?: string;
}

/**
 * Provisioning: staff create the client's starter website with the theme and palette they chose,
 * before the owner has signed in (ADR-0009 decision 8). Same blueprint and same rules as the
 * owner's own path: every section starts unapproved, so nothing can be published.
 */
export async function createStarterWebsite(tx: Sql, input: CreateStarterWebsiteInput): Promise<CreatedWebsite> {
  await assertCanProvision(tx, input.requestedBy);
  return insertDraftWebsite(tx, input, { paletteKey: input.paletteKey, provisioned: true });
}

async function insertDraftWebsite(
  tx: Sql,
  input: CreateDraftWebsiteInput,
  options: { paletteKey?: string; provisioned?: boolean },
): Promise<CreatedWebsite> {
  const { rows: businesses } = await tx.query<{ industry_key: string | null }>(
    `select i.key as industry_key from public.businesses b
       left join public.industries i on i.id = b.industry_id where b.id = $1`,
    [input.businessId],
  );
  const industry = businesses[0]?.industry_key;
  if (!businesses[0]) throw new WebsiteError('not_found', 'Business not found.');
  if (!industry || !isIndustryKey(industry)) {
    throw new WebsiteError('invalid', 'Choose your industry before creating a website.');
  }

  const { rows: existing } = await tx.query('select 1 from public.websites where business_id = $1', [input.businessId]);
  if (existing.length > 0) throw new WebsiteError('conflict', 'This business already has a website.');

  const { rows: candidates } = await tx.query<PublishedThemeRow>(
    `select * from public.public_theme_catalogue
      where ($1::text is null and industry_key = $2 and tier = 'essential') or key = $1
      order by name limit 1`,
    [input.themeKey ?? null, industry],
  );
  const theme = candidates[0];
  if (!theme) throw new WebsiteError('unavailable', 'No theme is available for this industry yet.');
  const manifest = readManifest(theme.manifest);
  if (manifest.industry !== industry && !manifest.secondaryIndustries.includes(industry)) {
    throw new WebsiteError('invalid', 'That theme is not designed for this industry.');
  }
  if (options.paletteKey && !manifest.palettes.some((p) => p.key === options.paletteKey)) {
    throw new WebsiteError('invalid', 'That palette is not offered by this theme.');
  }
  const brand = options.paletteKey ? { paletteKey: options.paletteKey } : {};

  const { rows: websites } = await tx.query<{ id: string }>(
    `insert into public.websites (business_id, theme_version_id, brand_settings, created_by)
     values ($1, $2, $3::jsonb, $4) returning id`,
    [input.businessId, theme.theme_version_id, JSON.stringify(brand), input.requestedBy],
  );
  const websiteId = websites[0]!.id;

  let sectionCount = 0;
  const pages = draftPagesFor(industry);
  for (const [pageIndex, page] of pages.entries()) {
    const { rows: pageRows } = await tx.query<{ id: string }>(
      `insert into public.website_pages
         (website_id, business_id, kind, slug, title, blueprint_key, sort_order, nav_visible)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
      [websiteId, input.businessId, page.kind, page.slug, page.title, page.blueprintKey, pageIndex, page.navVisible],
    );
    for (const [sectionIndex, section] of page.sections.entries()) {
      const parsed = parseSectionContent(section.type, section.content);
      if (!parsed.ok) throw new Error(`Blueprint ${industry} produced invalid ${section.type} content`);
      await tx.query(
        `insert into public.page_sections
           (page_id, website_id, business_id, section_type, sort_order, required, content)
         values ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [pageRows[0]!.id, websiteId, input.businessId, section.type, sectionIndex, section.required, JSON.stringify(parsed.content)],
      );
      sectionCount += 1;
    }
  }

  await tx.query(`select private.log_audit('website.created', $1, 'website', $2, null, $3::jsonb)`, [
    input.businessId,
    websiteId,
    JSON.stringify({
      theme: theme.key,
      industry,
      pages: pages.length,
      sections: sectionCount,
      requestedBy: input.requestedBy,
      ...(options.paletteKey ? { palette: options.paletteKey } : {}),
      ...(options.provisioned ? { provisioned: true } : {}),
    }),
  ]);
  return { websiteId, themeKey: theme.key, pages: pages.length, sections: sectionCount };
}

export interface LoadedWebsite {
  websiteId: string;
  status: string;
  themeVersionId: string;
  themeKey: string;
  themeVersion: string;
  site: RenderableSite;
}

interface BusinessRow {
  display_name: string;
  contact_email: string | null;
  contact_phone: string | null;
  whatsapp_number: string | null;
  address_line: string | null;
  city: string | null;
  state_region: string | null;
  settings: unknown;
}

/** Loads a business's draft website as renderer input. Returns null when it has no website yet. */
export async function loadDraftSite(tx: Sql, businessId: string): Promise<LoadedWebsite | null> {
  const { rows: websites } = await tx.query<{
    id: string;
    status: string;
    theme_version_id: string;
    brand_settings: unknown;
    display_settings: unknown;
    theme_key: string;
    semver: string;
  }>(
    `select w.id, w.status, w.theme_version_id, w.brand_settings, w.display_settings, t.key as theme_key, tv.semver
       from public.websites w
       join public.theme_versions tv on tv.id = w.theme_version_id
       join public.themes t on t.id = tv.theme_id
      where w.business_id = $1`,
    [businessId],
  );
  const website = websites[0];
  if (!website) return null;

  const { rows: businesses } = await tx.query<BusinessRow>(
    `select display_name, contact_email::text as contact_email, contact_phone, whatsapp_number,
            address_line, city, state_region, settings
       from public.businesses where id = $1`,
    [businessId],
  );
  const business = businesses[0];
  if (!business) return null;

  const { rows: pageRows } = await tx.query<{
    id: string; kind: PageKind; slug: string; title: string; blueprint_key: string;
    nav_visible: boolean; seo_title: string | null; seo_description: string | null;
  }>(
    `select id, kind, slug, title, blueprint_key, nav_visible, seo_title, seo_description
       from public.website_pages where website_id = $1 order by sort_order, slug`,
    [website.id],
  );
  const { rows: sectionRows } = await tx.query<{
    id: string; page_id: string; section_type: string; variant: string | null; visible: boolean; content: unknown;
  }>(
    `select id, page_id, section_type, variant, visible, content
       from public.page_sections where website_id = $1 order by page_id, sort_order`,
    [website.id],
  );

  const pages: RenderablePage[] = pageRows.map((page) => ({
    id: page.id,
    slug: page.slug,
    title: page.title,
    kind: page.kind,
    blueprintKey: page.blueprint_key,
    navVisible: page.nav_visible,
    ...(page.seo_title ? { seoTitle: page.seo_title } : {}),
    ...(page.seo_description ? { seoDescription: page.seo_description } : {}),
    sections: sectionRows
      .filter((s) => s.page_id === page.id)
      .map((s) => ({ id: s.id, type: s.section_type, variant: s.variant, visible: s.visible, content: s.content })),
  }));

  const settings = (business.settings ?? {}) as Record<string, unknown>;
  const address = [business.address_line, business.city, business.state_region].filter(Boolean).join(', ');
  return {
    websiteId: website.id,
    status: website.status,
    themeVersionId: website.theme_version_id,
    themeKey: website.theme_key,
    themeVersion: website.semver,
    site: {
      business: {
        name: business.display_name,
        ...(typeof settings.tagline === 'string' ? { tagline: settings.tagline } : {}),
        ...(business.contact_phone ? { phone: business.contact_phone } : {}),
        ...(business.whatsapp_number ? { whatsapp: business.whatsapp_number } : {}),
        ...(business.contact_email ? { email: business.contact_email } : {}),
        ...(address ? { address } : {}),
      },
      pages,
      catalogue: EMPTY_CATALOGUE,
      brand: website.brand_settings,
      display: website.display_settings,
      isSample: false,
    },
  };
}

/**
 * A fingerprint of everything a theme switch must not change: pages and section content, order,
 * visibility and approval. Variants and settings are excluded because switching may change them.
 */
export async function websiteContentHash(tx: Sql, websiteId: string): Promise<string> {
  const { rows: pages } = await tx.query(
    `select id, kind, slug, title, blueprint_key, sort_order, nav_visible, seo_title, seo_description, content_status
       from public.website_pages where website_id = $1 order by id`,
    [websiteId],
  );
  const { rows: sections } = await tx.query(
    `select id, page_id, section_type, sort_order, visible, required, content, ai_generated, customer_approved_at::text as customer_approved_at
       from public.page_sections where website_id = $1 order by id`,
    [websiteId],
  );
  return createHash('sha256').update(canonicalJson({ pages, sections })).digest('hex');
}
