import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Sql } from '@eds/db';
import { createFixtures, createTestDatabase, type Fixtures, type TestDatabase } from '@eds/db/testing';
import {
  EntitlementError,
  getEffectiveEntitlement,
  grantEntitlementsForLineItem,
  requireCapacity,
  requireFeature,
} from '../src/index.ts';

let t: TestDatabase;
let f: Fixtures;
let lineItemId: string;

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);
  await t.admin.query(
    `insert into public.feature_definitions (key, kind, description, default_bool, default_quantity) values
       ('online_ordering', 'boolean', 'Online ordering', false, null),
       ('extra_pages', 'limit', 'Pages', null, 2)`,
  );
  const { rows: product } = await t.admin.query<{ id: string }>(
    `insert into public.commercial_products (sku, name, category, status)
     values ('TEST-ORDERING', 'Ordering', 'online_ordering', 'active') returning id`,
  );
  const { rows: order } = await t.admin.query<{ id: string }>(
    `insert into public.orders (business_id, currency, subtotal_minor, total_minor, totals_snapshot, status)
     values ($1, 'NGN', 0, 0, '{}', 'paid') returning id`,
    [f.tenantA.businessId],
  );
  const { rows: line } = await t.admin.query<{ id: string }>(
    `insert into public.order_line_items
       (order_id, business_id, product_id, product_snapshot, price_snapshot, quantity,
        unit_amount_minor, line_total_minor, billing_interval)
     values ($1, $2, $3, $4, '{}', 1, 0, 0, 'one_time') returning id`,
    [
      order[0]!.id,
      f.tenantA.businessId,
      product[0]!.id,
      JSON.stringify({
        grants: [
          { feature_key: 'online_ordering', bool_value: true },
          { feature_key: 'extra_pages', grant_mode: 'add', quantity: 3 },
        ],
      }),
    ],
  );
  lineItemId = line[0]!.id;
});

afterAll(async () => {
  await t?.close();
});

const asOwner = <T>(fn: (tx: Sql) => Promise<T>) => t.asUser(f.tenantA.owner, fn);

describe('entitlement service', () => {
  it('denies features that have not been purchased', async () => {
    await expect(asOwner((tx) => requireFeature(tx, f.tenantA.businessId, 'online_ordering'))).rejects.toBeInstanceOf(
      EntitlementError,
    );
    await expect(asOwner((tx) => requireCapacity(tx, f.tenantA.businessId, 'extra_pages', 2))).rejects.toMatchObject({
      code: 'limit_reached',
    });
  });

  it('enables features once the paid line is granted', async () => {
    expect(await t.asService((tx) => grantEntitlementsForLineItem(tx, lineItemId))).toBe(2);
    expect(await t.asService((tx) => grantEntitlementsForLineItem(tx, lineItemId))).toBe(0);

    await asOwner((tx) => requireFeature(tx, f.tenantA.businessId, 'online_ordering'));
    await asOwner((tx) => requireCapacity(tx, f.tenantA.businessId, 'extra_pages', 4));
    await expect(asOwner((tx) => requireCapacity(tx, f.tenantA.businessId, 'extra_pages', 5))).rejects.toMatchObject({
      code: 'limit_reached',
    });
    expect(await asOwner((tx) => getEffectiveEntitlement(tx, f.tenantA.businessId, 'extra_pages'))).toEqual({
      feature: 'extra_pages',
      kind: 'limit',
      quantity: 5,
    });
  });

  it('refuses entitlement lookups across tenants', async () => {
    await expect(
      t.asUser(f.tenantB.owner, (tx) => getEffectiveEntitlement(tx, f.tenantA.businessId, 'online_ordering')),
    ).rejects.toThrow(/not permitted/);
  });
});
