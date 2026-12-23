import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createFixtures, createTestDatabase, type Fixtures, type TestDatabase } from '@eds/db/testing';
import { BLUEPRINTS, INDUSTRY_KEYS, createManifest, themeManifest, type IndustryKey } from '@eds/content-model';
import { createDraftWebsite, createStarterWebsite, loadDraftSite, websiteContentHash } from '@eds/domain-content';
import { THEME_MANIFESTS, themeManifestsForIndustry } from '@eds/theme-registry';
import {
  applyThemeSwitch,
  listPublishedThemes,
  previewThemeSwitch,
  saveCustomisation,
  syncThemeRegistry,
} from '../src/index.ts';

let t: TestDatabase;
let f: Fixtures;

async function makeBusiness(industry: IndustryKey, label: string) {
  const owner = await t.createAuthUser(`owner-${label}@example.test`);
  const { rows } = await t.admin.query<{ id: string }>(
    `insert into public.businesses (slug, display_name, industry_id)
     values ($1, $2, (select id from public.industries where key = $3)) returning id`,
    [`biz-${label.replaceAll('_', '-')}`, `Business ${label}`, industry],
  );
  await t.admin.query(
    `insert into public.business_memberships (business_id, user_id, role, accepted_at) values ($1, $2, 'owner', now())`,
    [rows[0]!.id, owner],
  );
  return { businessId: rows[0]!.id, owner };
}

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);
  for (const key of INDUSTRY_KEYS) {
    await t.admin.query('insert into public.industries (key, name) values ($1, $2)', [key, BLUEPRINTS[key].name]);
  }
  await t.admin.query(
    `update public.businesses set industry_id = (select id from public.industries where key = 'retail_fashion')
      where id = $1`,
    [f.tenantA.businessId],
  );
  await t.admin.query(
    `update public.businesses set industry_id = (select id from public.industries where key = 'real_estate')
      where id = $1`,
    [f.tenantB.businessId],
  );
  await t.asService((tx) => syncThemeRegistry(tx, THEME_MANIFESTS, { publishEssential: true }));
});

afterAll(async () => {
  await t?.close();
});

describe('theme registry sync', () => {
  it('records every theme package and publishes the Essential ones', async () => {
    const themes = await t.asAnon((tx) => listPublishedThemes(tx));
    expect(themes.map((theme) => theme.key).sort()).toEqual(THEME_MANIFESTS.map((m) => m.key).sort());
    for (const key of INDUSTRY_KEYS) {
      const forIndustry = await t.asAnon((tx) => listPublishedThemes(tx, { industryKey: key }));
      expect(forIndustry.length, key).toBeGreaterThanOrEqual(2);
    }
  });

  it('is idempotent', async () => {
    const report = await t.asService((tx) => syncThemeRegistry(tx, THEME_MANIFESTS, { publishEssential: true }));
    expect(report.themesCreated).toEqual([]);
    expect(report.versionsCreated).toEqual([]);
    expect(report.published).toEqual([]);
    expect(report.unchanged).toHaveLength(THEME_MANIFESTS.length);
  });

  it('refuses to change a released version and asks for a new one', async () => {
    const changed = themeManifest.parse({ ...THEME_MANIFESTS[0]!, description: THEME_MANIFESTS[0]!.description });
    const edited = themeManifest.parse({
      ...changed,
      palettes: changed.palettes.map((p, i) => (i === 0 ? { ...p, name: `${p.name} (edited)` } : p)),
    });
    await expect(t.asService((tx) => syncThemeRegistry(tx, [edited]))).rejects.toThrow(/bump the theme version/);
  });

  it('does not republish a theme an administrator has unpublished', async () => {
    const target = THEME_MANIFESTS.at(-1)!;
    await t.admin.query(`update public.themes set status = 'unpublished' where key = $1`, [target.key]);
    await t.asService((tx) => syncThemeRegistry(tx, THEME_MANIFESTS, { publishEssential: true }));
    const themes = await t.asAnon((tx) => listPublishedThemes(tx));
    expect(themes.map((theme) => theme.key)).not.toContain(target.key);
    await t.admin.query(`update public.themes set status = 'published' where key = $1`, [target.key]);
  });
});

describe('draft websites', () => {
  it('lets owners and editors create one from the industry blueprint and nobody else', async () => {
    const { tenantA } = f;
    for (const userId of [tenantA.viewer, tenantA.pendingInvitee, f.outsider, f.tenantB.owner]) {
      await expect(
        t.asService((tx) => createDraftWebsite(tx, { businessId: tenantA.businessId, requestedBy: userId })),
      ).rejects.toMatchObject({ code: 'forbidden' });
    }
    const created = await t.asService((tx) =>
      createDraftWebsite(tx, { businessId: tenantA.businessId, requestedBy: tenantA.editor }),
    );
    const blueprint = BLUEPRINTS.retail_fashion;
    expect(created.pages).toBe(blueprint.pages.length);
    expect(created.sections).toBe(blueprint.pages.reduce((n, p) => n + p.sections.length, 0));
    expect(themeManifestsForIndustry('retail_fashion').map((m) => m.key)).toContain(created.themeKey);
  });

  it('creates one website per business', async () => {
    await expect(
      t.asService((tx) => createDraftWebsite(tx, { businessId: f.tenantA.businessId, requestedBy: f.tenantA.owner })),
    ).rejects.toMatchObject({ code: 'conflict' });
  });

  it('starts every section unapproved so starter text cannot be published by accident', async () => {
    const { rows } = await t.admin.query<{ n: number }>(
      `select count(*)::int as n from public.page_sections where business_id = $1 and customer_approved_at is not null`,
      [f.tenantA.businessId],
    );
    expect(rows[0]!.n).toBe(0);
  });

  it('refuses a theme built for another industry', async () => {
    await expect(
      t.asService((tx) =>
        createDraftWebsite(tx, { businessId: f.tenantB.businessId, requestedBy: f.tenantB.owner, themeKey: 'retail-atelier' }),
      ),
    ).rejects.toMatchObject({ code: 'invalid' });
  });

  it('loads a draft as renderer input', async () => {
    const loaded = await t.asService((tx) => loadDraftSite(tx, f.tenantA.businessId));
    expect(loaded?.site.pages[0]?.slug).toBe('');
    expect(loaded?.site.isSample).toBe(false);
    expect(loaded?.site.business.name).toBeTruthy();
    expect(await t.asService((tx) => loadDraftSite(tx, f.tenantB.businessId))).toBeNull();
  });

  it('keeps tenants apart: members see only their own website through RLS', async () => {
    const own = await t.asUser(f.tenantA.viewer, (tx) => tx.query('select id from public.websites'));
    expect(own.rows).toHaveLength(1);
    const other = await t.asUser(f.tenantB.owner, (tx) => tx.query('select id from public.websites'));
    expect(other.rows).toHaveLength(0);
    const { rows } = await t.admin.query<{ status: string }>('select status from public.websites');
    expect(rows.every((r) => r.status === 'draft')).toBe(true);
  });

  it('gives customers no direct write access to website tables', async () => {
    await expect(
      t.asUser(f.tenantA.owner, (tx) => tx.query(`update public.websites set status = 'published'`)),
    ).rejects.toThrow(/permission denied/);
    await expect(
      t.asUser(f.tenantA.owner, (tx) => tx.query(`update public.page_sections set content = '{}'::jsonb`)),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('starter websites created by staff at provisioning', () => {
  it('uses the theme and palette staff chose, with every section unapproved', async () => {
    const { businessId } = await makeBusiness('restaurants_food', 'starter-ok');
    const manifest = themeManifestsForIndustry('restaurants_food')[0]!;
    const palette = manifest.palettes.at(-1)!.key;
    const created = await t.asService((tx) =>
      createStarterWebsite(tx, { businessId, requestedBy: f.staff.operator, themeKey: manifest.key, paletteKey: palette }),
    );
    expect(created.themeKey).toBe(manifest.key);
    expect(created.pages).toBe(BLUEPRINTS.restaurants_food.pages.length);

    const [website] = (
      await t.admin.query<{ brand_settings: { paletteKey?: string } }>('select brand_settings from public.websites where business_id = $1', [
        businessId,
      ])
    ).rows;
    expect(website!.brand_settings.paletteKey).toBe(palette);
    const { rows: approved } = await t.admin.query(
      'select 1 from public.page_sections where business_id = $1 and customer_approved_at is not null',
      [businessId],
    );
    expect(approved).toEqual([]);
  });

  it('is refused to customers and support staff, and to palettes the theme does not offer', async () => {
    const { businessId, owner } = await makeBusiness('restaurants_food', 'starter-bad');
    const themeKey = themeManifestsForIndustry('restaurants_food')[0]!.key;
    for (const requestedBy of [owner, f.staff.support, f.staff.inactiveAdmin, f.outsider]) {
      await expect(
        t.asService((tx) => createStarterWebsite(tx, { businessId, requestedBy, themeKey })),
      ).rejects.toMatchObject({ code: 'forbidden' });
    }
    await expect(
      t.asService((tx) =>
        createStarterWebsite(tx, { businessId, requestedBy: f.staff.operator, themeKey, paletteKey: 'no-such-palette' }),
      ),
    ).rejects.toMatchObject({ code: 'invalid' });
    const { rows } = await t.admin.query('select 1 from public.websites where business_id = $1', [businessId]);
    expect(rows).toEqual([]);
  });
});

describe('theme switching', () => {
  it('previews without changing anything', async () => {
    const before = await t.asService((tx) => loadDraftSite(tx, f.tenantA.businessId));
    const plan = await t.asService((tx) =>
      previewThemeSwitch(tx, { businessId: f.tenantA.businessId, themeKey: 'retail-market', requestedBy: f.tenantA.owner }),
    );
    expect(plan.canApply).toBe(true);
    const after = await t.asService((tx) => loadDraftSite(tx, f.tenantA.businessId));
    expect(after?.themeKey).toBe(before?.themeKey);
  });

  it('denies viewers and outsiders', async () => {
    for (const userId of [f.tenantA.viewer, f.outsider]) {
      await expect(
        t.asService((tx) =>
          applyThemeSwitch(tx, { businessId: f.tenantA.businessId, themeKey: 'retail-market', requestedBy: userId }),
        ),
      ).rejects.toMatchObject({ code: 'forbidden' });
    }
  });

  it('applies a switch without touching content, and records it', async () => {
    const website = await t.asService((tx) => loadDraftSite(tx, f.tenantA.businessId));
    const target = website!.themeKey === 'retail-market' ? 'retail-atelier' : 'retail-market';
    const hashBefore = await t.asService((tx) => websiteContentHash(tx, website!.websiteId));
    await t.asService((tx) =>
      applyThemeSwitch(tx, { businessId: f.tenantA.businessId, themeKey: target, requestedBy: f.tenantA.editor }),
    );
    const after = await t.asService((tx) => loadDraftSite(tx, f.tenantA.businessId));
    expect(after?.themeKey).toBe(target);
    expect(await t.asService((tx) => websiteContentHash(tx, website!.websiteId))).toBe(hashBefore);
    const { rows } = await t.admin.query<{ action: string }>(
      `select action from audit.audit_events where action = 'website.theme_switched' and business_id = $1`,
      [f.tenantA.businessId],
    );
    expect(rows).toHaveLength(1);
  });

  it('refuses to apply the theme the website already uses', async () => {
    const website = await t.asService((tx) => loadDraftSite(tx, f.tenantA.businessId));
    await expect(
      t.asService((tx) =>
        applyThemeSwitch(tx, { businessId: f.tenantA.businessId, themeKey: website!.themeKey, requestedBy: f.tenantA.owner }),
      ),
    ).rejects.toMatchObject({ code: 'conflict' });
  });

  it('never applies a paid theme without its entitlement', async () => {
    const base = THEME_MANIFESTS.find((m) => m.key === 'retail-market')!;
    const premium = themeManifest.parse({ ...base, key: 'retail-premium-test', name: 'Premium test', tier: 'premium' });
    await t.admin.query(
      `insert into public.commercial_products (sku, name, category, status)
       values ('THEME-PREMIUM-TEST', 'Premium test theme', 'premium_theme', 'active')`,
    );
    await t.admin.query(
      `insert into public.feature_definitions (key, kind, description, default_bool)
       values ('theme:retail-premium-test', 'boolean', 'Premium test theme', false)`,
    );
    await t.asService((tx) => syncThemeRegistry(tx, [premium]));
    await t.admin.query(
      `update public.themes set commercial_product_id = (select id from public.commercial_products where sku = 'THEME-PREMIUM-TEST')
        where key = 'retail-premium-test'`,
    );
    await t.admin.query(`update public.themes set status = 'published' where key = 'retail-premium-test'`);
    await t.admin.query(
      `update public.theme_versions set status = 'published'
        where theme_id = (select id from public.themes where key = 'retail-premium-test')`,
    );

    const request = { businessId: f.tenantA.businessId, themeKey: 'retail-premium-test', requestedBy: f.tenantA.owner };
    const plan = await t.asService((tx) => previewThemeSwitch(tx, request));
    expect(plan.requiresPurchase).toBe(true);
    expect(plan.canApply).toBe(false);
    await expect(t.asService((tx) => applyThemeSwitch(tx, request))).rejects.toMatchObject({ code: 'forbidden' });
  });
});

describe('switching between every pair of themes within an industry', () => {
  for (const industry of INDUSTRY_KEYS) {
    it(`leaves content untouched and round-trips for ${industry}`, async () => {
      const manifests = themeManifestsForIndustry(industry);
      const { businessId, owner } = await makeBusiness(industry, industry);
      const created = await t.asService((tx) =>
        createDraftWebsite(tx, { businessId, requestedBy: owner, themeKey: manifests[0]!.key }),
      );
      const hash = await t.asService((tx) => websiteContentHash(tx, created.websiteId));

      for (const from of manifests) {
        for (const to of manifests) {
          if (from.key === to.key) continue;
          const current = await t.asService((tx) => loadDraftSite(tx, businessId));
          if (current!.themeKey !== from.key) {
            await t.asService((tx) => applyThemeSwitch(tx, { businessId, themeKey: from.key, requestedBy: owner }));
          }
          await t.asService((tx) => applyThemeSwitch(tx, { businessId, themeKey: to.key, requestedBy: owner }));
          expect(await t.asService((tx) => websiteContentHash(tx, created.websiteId)), `${from.key} -> ${to.key}`).toBe(hash);
        }
      }
    });
  }
});

describe('switching to a theme with fewer sections or variants', () => {
  const base = THEME_MANIFESTS.find((m) => m.key === 'retail-market')!;
  const full = createManifest({
    key: 'retail-limited-test',
    name: 'Limited test',
    description: 'A test theme that supports fewer sections.',
    industry: 'retail_fashion',
    palettes: base.palettes,
    fontPairings: base.fontPairings,
    shape: base.shape,
    withoutVariants: { hero: ['overlay'] },
  });
  const limited = themeManifest.parse({
    ...full,
    sections: Object.fromEntries(Object.entries(full.sections).filter(([type]) => type !== 'gallery')),
  });

  it('hides unsupported sections without deleting them and remembers displaced variants', async () => {
    const { businessId, owner } = await makeBusiness('retail_fashion', 'limited');
    await t.asService((tx) => syncThemeRegistry(tx, [limited], { publishEssential: true }));
    const created = await t.asService((tx) =>
      createDraftWebsite(tx, { businessId, requestedBy: owner, themeKey: 'retail-atelier' }),
    );
    await t.admin.query(`update public.page_sections set variant = 'overlay' where website_id = $1 and section_type = 'hero'`, [
      created.websiteId,
    ]);
    const hash = await t.asService((tx) => websiteContentHash(tx, created.websiteId));

    const plan = await t.asService((tx) =>
      applyThemeSwitch(tx, { businessId, themeKey: 'retail-limited-test', requestedBy: owner }),
    );
    expect(plan.variantChanges.some((c) => c.type === 'hero' && c.reason === 'unsupported_variant')).toBe(true);
    expect(plan.themeHiddenSectionIds.length).toBeGreaterThan(0);

    const { rows: hidden } = await t.admin.query<{ n: number }>(
      `select count(*)::int as n from public.page_sections where website_id = $1 and section_type = 'gallery'`,
      [created.websiteId],
    );
    expect(hidden[0]!.n).toBeGreaterThan(0); // still stored
    expect(await t.asService((tx) => websiteContentHash(tx, created.websiteId))).toBe(hash);

    const back = await t.asService((tx) => applyThemeSwitch(tx, { businessId, themeKey: 'retail-atelier', requestedBy: owner }));
    expect(back.variantChanges.some((c) => c.reason === 'restored' && c.to === 'overlay')).toBe(true);
    const { rows: hero } = await t.admin.query<{ variant: string | null; variant_history: unknown[] }>(
      `select variant, variant_history from public.page_sections where website_id = $1 and section_type = 'hero'`,
      [created.websiteId],
    );
    expect(hero[0]).toMatchObject({ variant: 'overlay', variant_history: [] });
    const loaded = await t.asService((tx) => loadDraftSite(tx, businessId));
    expect((loaded!.site.display as { themeHiddenSectionIds: string[] }).themeHiddenSectionIds).toEqual([]);
  });
});

describe('customisation', () => {
  it('saves valid choices and keeps hidden-section state', async () => {
    const { businessId, owner } = await makeBusiness('retail_fashion', 'custom-ok');
    await t.asService((tx) => createDraftWebsite(tx, { businessId, requestedBy: owner, themeKey: 'retail-market' }));
    const result = await t.asService((tx) =>
      saveCustomisation(tx, {
        businessId,
        requestedBy: owner,
        settings: { paletteKey: 'berry', customColours: { primary: '#7a1040' }, density: 'compact', buttonShape: 'pill' },
      }),
    );
    expect(result).toEqual({ ok: true });
    const loaded = await t.asService((tx) => loadDraftSite(tx, businessId));
    expect(loaded!.site.brand).toMatchObject({ paletteKey: 'berry', customColours: { primary: '#7a1040' } });
    expect(loaded!.site.display).toMatchObject({ density: 'compact', buttonShape: 'pill', themeHiddenSectionIds: [] });
  });

  it('refuses unreadable colours and options the theme does not offer, and stores nothing', async () => {
    const { businessId, owner } = await makeBusiness('retail_fashion', 'custom-bad');
    await t.asService((tx) => createDraftWebsite(tx, { businessId, requestedBy: owner, themeKey: 'retail-atelier' }));
    for (const settings of [
      { customColours: { primary: '#ffee99' } },
      { paletteKey: 'no-such-palette' },
      { density: 'compact' },
      { headerStyle: 'wide' },
      { customColours: { primary: 'red' } },
    ]) {
      const result = await t.asService((tx) => saveCustomisation(tx, { businessId, requestedBy: owner, settings }));
      expect(result.ok, JSON.stringify(settings)).toBe(false);
    }
    const loaded = await t.asService((tx) => loadDraftSite(tx, businessId));
    expect(loaded!.site.brand).toEqual({});
  });

  it('is limited to owners and editors', async () => {
    await expect(
      t.asService((tx) =>
        saveCustomisation(tx, { businessId: f.tenantA.businessId, requestedBy: f.tenantA.viewer, settings: {} }),
      ),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });
});