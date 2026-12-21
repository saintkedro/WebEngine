import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createFixtures,
  createTestDatabase,
  expectDenied,
  type Fixtures,
  type TestDatabase,
} from '@eds/db/testing';
import {
  approvePrice,
  createPriceDraft,
  createProduct,
  listPublicPrices,
  publishPrice,
  resolvePrice,
  setProductAdvertised,
  setProductFeatureGrants,
  submitPriceForApproval,
  upsertFeatureDefinition,
} from '../src/catalogue.ts';

// The service layer drives the same database rules an administrator meets in the
// admin interface. Amounts are arbitrary test values, not commercial prices.

let t: TestDatabase;
let f: Fixtures;
let productId: string;

const DAY = 24 * 60 * 60 * 1000;

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);
});

afterAll(async () => {
  await t?.close();
});

describe('catalogue service', () => {
  it('lets an admin create a product with feature grants', async () => {
    productId = await t.asUser(f.staff.admin, async (tx) => {
      await upsertFeatureDefinition(tx, { key: 'site_pages', kind: 'limit', description: 'Pages', defaultQuantity: 0 });
      const product = await createProduct(tx, {
        sku: 'TEST-PKG',
        name: 'Test package',
        category: 'core_package',
        status: 'active',
        isAdvertised: true,
      });
      await setProductFeatureGrants(tx, product.id, [{ featureKey: 'site_pages', quantity: 5 }]);
      return product.id;
    });
    expect(productId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('rejects invalid input before it reaches the database', async () => {
    await expect(
      t.asUser(f.staff.admin, (tx) =>
        createPriceDraft(tx, {
          productId,
          currency: 'NGN',
          pricingModel: 'flat',
          amountMinor: 10.5,
          billingInterval: 'one_time',
          effectiveFrom: new Date(),
        }),
      ),
    ).rejects.toThrow();
  });

  it('refuses customers and non-admin staff', async () => {
    for (const actor of [f.tenantA.owner, f.staff.operator]) {
      await expectDenied(() =>
        t.asUser(actor, (tx) => createProduct(tx, { sku: 'ROGUE-1', name: 'Rogue', category: 'integration' })),
      );
    }
  });

  it('runs the full draft, submit, approve, publish workflow', async () => {
    const draft = await t.asUser(f.staff.admin, (tx) =>
      createPriceDraft(tx, {
        productId,
        currency: 'NGN',
        pricingModel: 'flat',
        amountMinor: 123_400,
        billingInterval: 'one_time',
        effectiveFrom: new Date(Date.now() - DAY),
      }),
    );
    expect(draft).toMatchObject({ status: 'draft', version: 1, amountMinor: 123_400 });

    await t.asUser(f.staff.admin, (tx) => submitPriceForApproval(tx, draft.id));
    await expectDenied(() => t.asUser(f.staff.admin, (tx) => approvePrice(tx, draft.id)));
    await t.asUser(f.staff.superAdmin, (tx) => approvePrice(tx, draft.id));
    await t.asUser(f.staff.superAdmin, (tx) => publishPrice(tx, draft.id));

    const listed = await t.asAnon((tx) => listPublicPrices(tx, { sku: 'TEST-PKG' }));
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ amountMinor: 123_400, currency: 'NGN', billingInterval: 'one_time' });

    const resolved = await t.asService((tx) => resolvePrice(tx, productId, 'NGN', 'one_time'));
    expect(resolved?.id).toBe(draft.id);
  });

  it('numbers versions per price line', async () => {
    const next = await t.asUser(f.staff.admin, (tx) =>
      createPriceDraft(tx, {
        productId,
        currency: 'NGN',
        pricingModel: 'flat',
        amountMinor: 1,
        billingInterval: 'one_time',
        effectiveFrom: new Date(Date.now() + 30 * DAY),
      }),
    );
    expect(next.version).toBe(2);
  });

  it('lets an admin stop and resume advertising a product, and refuses everyone else', async () => {
    await t.asUser(f.staff.admin, (tx) => setProductAdvertised(tx, productId, false));
    expect(await t.asAnon((tx) => listPublicPrices(tx, { sku: 'TEST-PKG' }))).toEqual([]);

    await expectDenied(() => t.asUser(f.staff.operator, (tx) => setProductAdvertised(tx, productId, true)));
    await expect(
      t.asUser(f.staff.admin, (tx) => setProductAdvertised(tx, '00000000-0000-0000-0000-000000000000', true)),
    ).rejects.toThrow(/not found/);

    await t.asUser(f.staff.admin, (tx) => setProductAdvertised(tx, productId, true));
    expect(await t.asAnon((tx) => listPublicPrices(tx, { sku: 'TEST-PKG' }))).toHaveLength(1);
  });

  it('returns null when a product cannot be bought in a currency', async () => {
    expect(await t.asService((tx) => resolvePrice(tx, productId, 'USD', 'one_time'))).toBeNull();
  });
});
