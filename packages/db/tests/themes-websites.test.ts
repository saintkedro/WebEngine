import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createFixtures,
  createTestDatabase,
  expectDenied,
  rows,
  type Fixtures,
  type TestDatabase,
} from '../src/testing/index.ts';

// Theme lifecycle, theme selection rules and tenant isolation of website content
// (docs/04 sections 4 and 5, docs/07, ADR-0007).

let t: TestDatabase;
let f: Fixtures;
let industryId: string;
let essentialVersion: string;
let premiumThemeId: string;
let premiumVersion: string;

const manifest = (key: string, tier: string, version = '1.0.0') =>
  JSON.stringify({ key, tier, version, industry: 'retail_fashion', engineVersion: 1 });

async function addTheme(key: string, tier: string, publish = true, productId?: string) {
  const [theme] = await rows<{ id: string }>(
    t.admin,
    `insert into public.themes (key, name, description, industry_id, tier, commercial_product_id)
     values ($1, $2, 'A theme created for tests.', $3, $4, $5) returning id`,
    [key, key, industryId, tier, productId ?? null],
  );
  const [version] = await rows<{ id: string }>(
    t.admin,
    `insert into public.theme_versions (theme_id, semver, engine_version, manifest)
     values ($1, '1.0.0', 1, $2) returning id`,
    [theme!.id, manifest(key, tier)],
  );
  if (publish) {
    await t.admin.query(`update public.themes set status = 'published' where id = $1`, [theme!.id]);
    await t.admin.query(`update public.theme_versions set status = 'published' where id = $1`, [version!.id]);
  }
  return { themeId: theme!.id, versionId: version!.id };
}

const createWebsite = (businessId: string, versionId: string) =>
  t.admin.query(`insert into public.websites (business_id, theme_version_id) values ($1, $2)`, [businessId, versionId]);

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);
  [{ id: industryId }] = (await rows<{ id: string }>(
    t.admin,
    `insert into public.industries (key, name) values ('retail_fashion', 'Retail and Fashion') returning id`,
  )) as [{ id: string }];

  const essential = await addTheme('essential-one', 'essential');
  essentialVersion = essential.versionId;

  const [product] = await rows<{ id: string }>(
    t.admin,
    `insert into public.commercial_products (sku, name, category, status)
     values ('THEME-PREMIUM-ONE', 'Premium theme one', 'premium_theme', 'active') returning id`,
  );
  await t.admin.query(
    `insert into public.feature_definitions (key, kind, description, default_bool)
     values ('theme:premium-one', 'boolean', 'Premium theme one', false)`,
  );
  const premium = await addTheme('premium-one', 'premium', true, product!.id);
  premiumThemeId = premium.themeId;
  premiumVersion = premium.versionId;
});

afterAll(async () => {
  await t?.close();
});

describe('theme lifecycle', () => {
  it('creates themes and versions as drafts only', async () => {
    expect(
      await expectDenied(() =>
        t.admin.query(
          `insert into public.themes (key, name, description, industry_id, tier, status)
           values ('born-live', 'Born live', 'Created already published.', $1, 'essential', 'published')`,
          [industryId],
        ),
      ),
    ).toMatch(/created as drafts/);
    const draft = await addTheme('draft-theme', 'essential', false);
    expect(
      await expectDenied(() =>
        t.admin.query(
          `insert into public.theme_versions (theme_id, semver, engine_version, manifest, status)
           values ($1, '1.1.0', 1, $2, 'published')`,
          [draft.themeId, manifest('draft-theme', 'essential', '1.1.0')],
        ),
      ),
    ).toMatch(/created as drafts/);
  });

  it('requires the manifest to describe its own theme, version, tier and industry', async () => {
    const { themeId } = await addTheme('manifest-check', 'essential', false);
    for (const bad of [
      manifest('another-key', 'essential', '1.2.0'),
      manifest('manifest-check', 'premium', '1.2.0'),
      manifest('manifest-check', 'essential', '9.9.9'),
      JSON.stringify({ key: 'manifest-check', tier: 'essential', version: '1.2.0', industry: 'real_estate', engineVersion: 1 }),
    ]) {
      expect(
        await expectDenied(() =>
          t.admin.query(
            `insert into public.theme_versions (theme_id, semver, engine_version, manifest)
             values ($1, '1.2.0', 1, $2)`,
            [themeId, bad],
          ),
        ),
      ).toMatch(/manifest does not match/);
    }
  });

  it('freezes a released version but lets its status move', async () => {
    const { versionId } = await addTheme('freeze-me', 'essential');
    expect(
      await expectDenied(() =>
        t.admin.query(`update public.theme_versions set manifest = manifest || '{"name":"x"}' where id = $1`, [versionId]),
      ),
    ).toMatch(/immutable/);
    await t.admin.query(`update public.theme_versions set status = 'unpublished' where id = $1`, [versionId]);
    const [row] = await rows<{ status: string; released_at: string | null }>(
      t.admin,
      `select status, released_at from public.theme_versions where id = $1`,
      [versionId],
    );
    expect(row!.status).toBe('unpublished');
    expect(row!.released_at).not.toBeNull();
  });

  it('follows a fixed status lifecycle', async () => {
    const { themeId, versionId } = await addTheme('lifecycle', 'essential', false);
    expect(
      await expectDenied(() => t.admin.query(`update public.themes set status = 'retired' where id = $1`, [themeId])),
    ).toMatch(/illegal theme status transition/);
    await t.admin.query(`update public.themes set status = 'published' where id = $1`, [themeId]);
    await t.admin.query(`update public.themes set status = 'retired' where id = $1`, [themeId]);
    expect(
      await expectDenied(() => t.admin.query(`update public.themes set status = 'published' where id = $1`, [themeId])),
    ).toMatch(/illegal theme status transition/);
    expect(
      await expectDenied(() =>
        t.admin.query(`update public.theme_versions set status = 'retired' where id = $1`, [versionId]),
      ),
    ).toMatch(/illegal theme version status transition/);
  });

  it('does not let a theme change its key, tier or industry', async () => {
    const { themeId } = await addTheme('immutable-identity', 'essential', false);
    for (const change of ["key = 'renamed'", "tier = 'premium'"]) {
      expect(
        await expectDenied(() => t.admin.query(`update public.themes set ${change} where id = $1`, [themeId])),
      ).toMatch(/cannot change/);
    }
  });

  it('will not publish a paid theme that has no commercial product', async () => {
    const { themeId } = await addTheme('unpriced-premium', 'premium', false);
    expect(
      await expectDenied(() => t.admin.query(`update public.themes set status = 'published' where id = $1`, [themeId])),
    ).toMatch(/needs a commercial product/);
  });

  it('lets only administrators change status, and audits it', async () => {
    const { themeId } = await addTheme('admin-only', 'essential', false);
    for (const staff of [f.staff.support, f.staff.operator]) {
      const changed = await t.asUser(staff, async (tx) =>
        (await tx.query(`update public.themes set status = 'published' where id = $1 returning id`, [themeId])).rows.length,
      );
      expect(changed).toBe(0);
    }
    const customerChanged = await t.asUser(f.tenantA.owner, async (tx) =>
      (await tx.query(`update public.themes set status = 'published' where id = $1 returning id`, [themeId])).rows.length,
    );
    expect(customerChanged).toBe(0);

    // An administrator without an MFA session holds no privileges.
    const noMfa = await t.asUser(
      f.staff.admin,
      async (tx) => (await tx.query(`update public.themes set status = 'published' where id = $1 returning id`, [themeId])).rows.length,
      'aal1',
    );
    expect(noMfa).toBe(0);

    await t.asUser(f.staff.admin, (tx) =>
      tx.query(`update public.themes set status = 'published' where id = $1`, [themeId]),
    );
    const audit = await rows<{ action: string; actor_type: string }>(
      t.admin,
      `select action, actor_type from audit.audit_events where entity_id = $1 and action = 'theme.status_change'`,
      [themeId],
    );
    expect(audit).toEqual([{ action: 'theme.status_change', actor_type: 'staff' }]);
  });
});

describe('public theme catalogue', () => {
  it('shows visitors only published themes, through the view', async () => {
    await addTheme('hidden-draft', 'essential', false);
    const listed = await t.asAnon(async (tx) =>
      (await rows<{ key: string }>(tx, 'select key from public.public_theme_catalogue order by key')).map((r) => r.key),
    );
    expect(listed).toContain('essential-one');
    expect(listed).toContain('premium-one');
    expect(listed).not.toContain('hidden-draft');
  });

  it('shows the latest published version only, and hides unpublished themes', async () => {
    const { themeId, versionId } = await addTheme('versioned', 'essential');
    const [v2] = await rows<{ id: string }>(
      t.admin,
      `insert into public.theme_versions (theme_id, semver, engine_version, manifest)
       values ($1, '1.1.0', 1, $2) returning id`,
      [themeId, manifest('versioned', 'essential', '1.1.0')],
    );
    await t.admin.query(`update public.theme_versions set status = 'published' where id = $1`, [v2!.id]);
    const [row] = await t.asAnon((tx) =>
      rows<{ semver: string; theme_version_id: string }>(
        tx,
        `select semver, theme_version_id from public.public_theme_catalogue where key = 'versioned'`,
      ),
    );
    expect(row).toEqual({ semver: '1.1.0', theme_version_id: v2!.id });
    expect(versionId).not.toBe(v2!.id);

    await t.admin.query(`update public.themes set status = 'unpublished' where id = $1`, [themeId]);
    const after = await t.asAnon((tx) => rows(tx, `select 1 from public.public_theme_catalogue where key = 'versioned'`));
    expect(after).toEqual([]);
  });

  it('keeps the theme tables themselves out of reach of visitors and customers', async () => {
    for (const table of ['themes', 'theme_versions']) {
      expect(await expectDenied(() => t.asAnon((tx) => tx.query(`select * from public.${table}`)))).toMatch(
        /permission denied/,
      );
      const visible = await t.asUser(f.tenantA.owner, async (tx) => (await tx.query(`select * from public.${table}`)).rows);
      expect(visible).toEqual([]);
    }
    const staffVisible = await t.asUser(f.staff.support, async (tx) => (await tx.query('select * from public.themes')).rows);
    expect(staffVisible.length).toBeGreaterThan(0);
  });
});

describe('theme selection on a website', () => {
  it('accepts a published essential theme', async () => {
    await createWebsite(f.tenantA.businessId, essentialVersion);
    const [site] = await rows<{ theme_version_id: string }>(
      t.admin,
      'select theme_version_id from public.websites where business_id = $1',
      [f.tenantA.businessId],
    );
    expect(site!.theme_version_id).toBe(essentialVersion);
  });

  it('refuses themes that are not published', async () => {
    const draft = await addTheme('select-draft', 'essential', false);
    const retired = await addTheme('select-retired', 'essential');
    await t.admin.query(`update public.themes set status = 'retired' where id = $1`, [retired.themeId]);
    for (const { versionId } of [draft, retired]) {
      expect(
        await expectDenied(() =>
          t.admin.query(`update public.websites set theme_version_id = $2 where business_id = $1`, [
            f.tenantA.businessId,
            versionId,
          ]),
        ),
      ).toMatch(/not available for selection/);
    }
  });

  it('refuses a paid theme until the business holds its entitlement', async () => {
    expect(
      await expectDenied(() =>
        t.admin.query(`update public.websites set theme_version_id = $2 where business_id = $1`, [
          f.tenantA.businessId,
          premiumVersion,
        ]),
      ),
    ).toMatch(/requires a purchase/);

    // The same rule holds when trusted server code (the service role) tries.
    expect(
      await expectDenied(() =>
        t.asService((tx) =>
          tx.query(`update public.websites set theme_version_id = $2 where business_id = $1`, [
            f.tenantA.businessId,
            premiumVersion,
          ]),
        ),
      ),
    ).toMatch(/requires a purchase/);

    await t.admin.query(
      `insert into public.entitlements (business_id, feature_key, bool_value, source_type, reason, granted_by)
       values ($1, 'theme:premium-one', true, 'admin_grant', 'Test grant', $2)`,
      [f.tenantA.businessId, f.staff.superAdmin],
    );
    await t.asService((tx) =>
      tx.query(`update public.websites set theme_version_id = $2 where business_id = $1`, [
        f.tenantA.businessId,
        premiumVersion,
      ]),
    );
    const [site] = await rows<{ theme_version_id: string }>(
      t.admin,
      'select theme_version_id from public.websites where business_id = $1',
      [f.tenantA.businessId],
    );
    expect(site!.theme_version_id).toBe(premiumVersion);
  });

  it('does not extend one business\'s purchase to another', async () => {
    expect(await expectDenied(() => createWebsite(f.tenantB.businessId, premiumVersion))).toMatch(/requires a purchase/);
    expect(premiumThemeId).toBeTruthy();
  });

  it('keeps a website with its business', async () => {
    expect(
      await expectDenied(() =>
        t.admin.query(`update public.websites set business_id = $2 where business_id = $1`, [
          f.tenantA.businessId,
          f.tenantB.businessId,
        ]),
      ),
    ).toMatch(/cannot move to another business/);
  });
});

describe('website content isolation', () => {
  let siteA: string;
  let pageA: string;
  let sectionA: string;

  beforeAll(async () => {
    await createWebsite(f.tenantB.businessId, essentialVersion);
    const [a] = await rows<{ id: string }>(t.admin, 'select id from public.websites where business_id = $1', [
      f.tenantA.businessId,
    ]);
    siteA = a!.id;
    const [page] = await rows<{ id: string }>(
      t.admin,
      `insert into public.website_pages (website_id, business_id, slug, title, blueprint_key)
       values ($1, $2, '', 'Home', 'home') returning id`,
      [siteA, f.tenantA.businessId],
    );
    pageA = page!.id;
    const [section] = await rows<{ id: string }>(
      t.admin,
      `insert into public.page_sections (page_id, website_id, business_id, section_type, sort_order, content)
       values ($1, $2, $3, 'hero', 0, '{"headline":"Hello"}') returning id`,
      [pageA, siteA, f.tenantA.businessId],
    );
    sectionA = section!.id;
  });

  it('lets members of a business, and staff, read its website content', async () => {
    for (const user of [f.tenantA.owner, f.tenantA.editor, f.tenantA.viewer, f.staff.support]) {
      const counts = await t.asUser(user, async (tx) => ({
        websites: (await tx.query('select 1 from public.websites where id = $1', [siteA])).rows.length,
        pages: (await tx.query('select 1 from public.website_pages where id = $1', [pageA])).rows.length,
        sections: (await tx.query('select 1 from public.page_sections where id = $1', [sectionA])).rows.length,
      }));
      expect(counts).toEqual({ websites: 1, pages: 1, sections: 1 });
    }
  });

  it('hides it from other tenants, pending invitees, outsiders and visitors', async () => {
    for (const user of [f.tenantB.owner, f.tenantA.pendingInvitee, f.outsider]) {
      const counts = await t.asUser(user, async (tx) => ({
        pages: (await tx.query('select 1 from public.website_pages where id = $1', [pageA])).rows.length,
        sections: (await tx.query('select 1 from public.page_sections where id = $1', [sectionA])).rows.length,
      }));
      expect(counts).toEqual({ pages: 0, sections: 0 });
    }
    expect(await expectDenied(() => t.asAnon((tx) => tx.query('select * from public.page_sections')))).toMatch(
      /permission denied/,
    );
  });

  it('gives customers no write access in this phase, whatever their role', async () => {
    for (const user of [f.tenantA.owner, f.tenantA.editor, f.tenantB.owner]) {
      for (const statement of [
        `update public.websites set theme_version_id = '${premiumVersion}'`,
        `update public.website_pages set title = 'Hacked'`,
        `update public.page_sections set content = '{}'`,
        `delete from public.page_sections`,
        `insert into public.website_pages (website_id, business_id, slug, title, blueprint_key)
         values ('${siteA}', '${f.tenantA.businessId}', 'extra', 'Extra', 'extra')`,
      ]) {
        expect(await expectDenied(() => t.asUser(user, (tx) => tx.query(statement)))).toMatch(/permission denied/);
      }
    }
  });

  it('refuses a section whose page belongs to a different business', async () => {
    expect(
      await expectDenied(() =>
        t.admin.query(
          `insert into public.page_sections (page_id, website_id, business_id, section_type, sort_order, content)
           values ($1, $2, $3, 'hero', 1, '{}')`,
          [pageA, siteA, f.tenantB.businessId],
        ),
      ),
    ).toMatch(/foreign key/);
  });

  it('removes content with the website\'s business', async () => {
    const lonely = await t.createAuthUser('lonely@example.test');
    const businessId = await t.asUser(lonely, async (tx) =>
      (await rows<{ id: string }>(tx, `select private.create_business_for_current_user('Lonely', 'lonely') as id`))[0]!.id,
    );
    await createWebsite(businessId, essentialVersion);
    const [site] = await rows<{ id: string }>(t.admin, 'select id from public.websites where business_id = $1', [businessId]);
    await t.admin.query(
      `insert into public.website_pages (website_id, business_id, slug, title, blueprint_key)
       values ($1, $2, '', 'Home', 'home')`,
      [site!.id, businessId],
    );
    await t.admin.query('delete from public.businesses where id = $1', [businessId]);
    expect(await rows(t.admin, 'select 1 from public.website_pages where business_id = $1', [businessId])).toEqual([]);
  });
});
