import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createFixtures,
  createTestDatabase,
  expectDenied,
  rows,
  type Fixtures,
  type TestDatabase,
} from '../src/testing/index.ts';

// Entitlements are granted only from paid order lines, exactly once, using the
// feature grants frozen into the line's product snapshot (docs/13).

let t: TestDatabase;
let f: Fixtures;
let productId: string;

async function createOrder(status: string, grants: unknown[], quantity = 1) {
  const [order] = await rows<{ id: string }>(
    t.admin,
    `insert into public.orders (business_id, currency, subtotal_minor, total_minor, totals_snapshot, status)
     values ($1, 'NGN', 0, 0, '{}', $2) returning id`,
    [f.tenantA.businessId, status],
  );
  const [line] = await rows<{ id: string }>(
    t.admin,
    `insert into public.order_line_items
       (order_id, business_id, product_id, product_snapshot, price_snapshot, quantity,
        unit_amount_minor, line_total_minor, billing_interval)
     values ($1, $2, $3, $4, '{}', $5, 0, 0, 'one_time') returning id`,
    [order!.id, f.tenantA.businessId, productId, JSON.stringify({ grants }), quantity],
  );
  return { orderId: order!.id, lineItemId: line!.id };
}

const grant = (lineItemId: string) =>
  t.asService(async (tx) =>
    (await rows<{ n: number }>(tx, 'select private.grant_entitlements_for_line_item($1) as n', [lineItemId]))[0]!.n,
  );

const effective = (feature: string) =>
  t.asUser(f.tenantA.owner, async (tx) =>
    (
      await rows<{ v: Record<string, unknown> }>(
        tx,
        'select private.effective_entitlement($1, $2) as v',
        [f.tenantA.businessId, feature],
      )
    )[0]!.v,
  );

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);
  await t.admin.query(
    `insert into public.feature_definitions (key, kind, description, default_bool, default_quantity) values
       ('booking', 'boolean', 'Booking system', false, null),
       ('pages', 'limit', 'Number of pages', null, 5)`,
  );
  const [product] = await rows<{ id: string }>(
    t.admin,
    `insert into public.commercial_products (sku, name, category, status)
     values ('TEST-ADDON', 'Test add-on', 'booking_system', 'active') returning id`,
  );
  productId = product!.id;
});

afterAll(async () => {
  await t?.close();
});

describe('entitlement grants', () => {
  it('uses feature defaults before anything is purchased', async () => {
    expect(await effective('booking')).toEqual({ feature: 'booking', kind: 'boolean', enabled: false });
    expect(await effective('pages')).toEqual({ feature: 'pages', kind: 'limit', quantity: 5 });
  });

  it('refuses to grant from an unpaid order', async () => {
    const { lineItemId } = await createOrder('pending_payment', [{ feature_key: 'booking', bool_value: true }]);
    expect(await expectDenied(() => grant(lineItemId))).toMatch(/not paid/);
    expect(await effective('booking')).toMatchObject({ enabled: false });
  });

  it('grants once from a paid order line, however often it is called', async () => {
    const { lineItemId } = await createOrder('paid', [{ feature_key: 'booking', bool_value: true }]);
    expect(await grant(lineItemId)).toBe(1);
    expect(await grant(lineItemId)).toBe(0);
    expect(await effective('booking')).toMatchObject({ enabled: true });
    const [{ n }] = (await rows<{ n: number }>(
      t.admin,
      'select count(*)::int as n from public.entitlements where source_line_item_id = $1',
      [lineItemId],
    )) as [{ n: number }];
    expect(n).toBe(1);
  });

  it('adds quantity grants multiplied by the purchased quantity', async () => {
    const { lineItemId } = await createOrder(
      'paid',
      [{ feature_key: 'pages', grant_mode: 'add', quantity: 1 }],
      3,
    );
    await grant(lineItemId);
    expect(await effective('pages')).toEqual({ feature: 'pages', kind: 'limit', quantity: 8 });
  });

  it('ignores revoked and expired entitlements', async () => {
    await t.admin.query(
      `update public.entitlements set status = 'revoked' where feature_key = 'pages'`,
    );
    expect(await effective('pages')).toMatchObject({ quantity: 5 });
  });

  it('writes an append-only event for every change', async () => {
    const events = await rows<{ event: string }>(
      t.admin,
      `select event from public.entitlement_events where business_id = $1 order by id`,
      [f.tenantA.businessId],
    );
    expect(events.map((e) => e.event)).toEqual(['granted', 'granted', 'revoked']);
    await expectDenied(() => t.admin.query('delete from public.entitlement_events'));
  });
});
