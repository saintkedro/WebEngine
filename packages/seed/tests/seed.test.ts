import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDatabase, rows, type TestDatabase } from '@eds/db/testing';
import { listPublicPrices } from '@eds/domain-pricing';
import { CORE_PACKAGE_SKU, PRODUCTS } from '../src/data.ts';
import { runSeed } from '../src/index.ts';

let t: TestDatabase;

beforeAll(async () => {
  t = await createTestDatabase();
});

afterAll(async () => {
  await t?.close();
});

describe('seed', () => {
  it('publishes the core package baseline through the full price workflow', async () => {
    const report = await runSeed(t.db);
    expect(report.industries).toBe(6);
    expect(report.productsCreated).toContain(CORE_PACKAGE_SKU);
    expect(report.pricesPublished).toEqual([`${CORE_PACKAGE_SKU} NGN v1`]);

    const expected = PRODUCTS.find((p) => p.product.sku === CORE_PACKAGE_SKU)!.price!;
    const listed = await t.asAnon((tx) => listPublicPrices(tx, { sku: CORE_PACKAGE_SKU }));
    expect(listed).toEqual([
      expect.objectContaining({
        currency: 'NGN',
        amountMinor: expected.amountMinor,
        billingInterval: 'one_time',
        pricingModel: 'flat',
      }),
    ]);

    const [record] = await rows<{ status: string; submitted_at: unknown; approved_at: unknown; published_at: unknown }>(
      t.admin,
      `select pr.status, pr.submitted_at, pr.approved_at, pr.published_at
         from public.price_records pr join public.commercial_products p on p.id = pr.product_id
        where p.sku = $1`,
      [CORE_PACKAGE_SKU],
    );
    expect(record!.status).toBe('published');
    expect(record!.submitted_at).not.toBeNull();
    expect(record!.approved_at).not.toBeNull();
    expect(record!.published_at).not.toBeNull();
  });

  it('only lists the advertised offer, with a published price', async () => {
    const listed = await t.asAnon((tx) => listPublicPrices(tx));
    expect(listed.map((p) => p.sku)).toEqual([CORE_PACKAGE_SKU]);

    const advertised = await rows<{ sku: string }>(
      t.admin,
      'select sku from public.commercial_products where is_advertised order by sku',
    );
    expect(advertised).toEqual([{ sku: CORE_PACKAGE_SKU }]);
  });

  it('is idempotent and never overrides existing data', async () => {
    const report = await runSeed(t.db);
    expect(report.productsCreated).toEqual([]);
    expect(report.pricesPublished).toEqual([]);
    const [{ n }] = (await rows<{ n: number }>(t.admin, 'select count(*)::int as n from public.price_records')) as [
      { n: number },
    ];
    expect(n).toBe(1);
  });

  it('records each run in the audit trail as the system actor', async () => {
    const events = await rows<{ actor_type: string }>(
      t.admin,
      `select actor_type from audit.audit_events where action = 'seed.run'`,
    );
    expect(events).toEqual([{ actor_type: 'system' }, { actor_type: 'system' }]);
  });

  it('registers the bundled themes as drafts and publishes Essential themes only when asked', async () => {
    const [before] = await rows<{ total: number; published: number }>(
      t.admin,
      `select count(*)::int as total, count(*) filter (where status = 'published')::int as published from public.themes`,
    );
    expect(before!.total).toBe(12);
    expect(before!.published).toBe(0);

    const report = await runSeed(t.db, new Date(), { publishEssentialThemes: true });
    expect(report.themes.published).toHaveLength(12);

    const again = await runSeed(t.db, new Date(), { publishEssentialThemes: true });
    expect(again.themes.published).toEqual([]);
    expect(again.themes.versionsCreated).toEqual([]);
  });
});
