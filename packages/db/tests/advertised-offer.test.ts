import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createFixtures,
  createTestDatabase,
  expectDenied,
  rows,
  type Fixtures,
  type TestDatabase,
} from '../src/testing/index.ts';

// ADR-0009 decision 3 and D-58: the public price list shows the advertised offer only.
// Amounts are arbitrary test values, not commercial prices.

let t: TestDatabase;
let f: Fixtures;
let offerId: string;
let addonId: string;
let plainId: string;

const DAY = 24 * 60 * 60 * 1000;

async function createProduct(sku: string, category: string, extra: { addon?: boolean; advertised?: boolean } = {}) {
  return t.asUser(f.staff.admin, async (tx) => {
    const [row] = await rows<{ id: string }>(
      tx,
      `insert into public.commercial_products (sku, name, category, status, is_addon, is_advertised)
       values ($1, $2, $3, 'active', $4, $5) returning id`,
      [sku, `Product ${sku}`, category, extra.addon ?? false, extra.advertised ?? false],
    );
    return row!.id;
  });
}

/** Publishes a price through the full workflow: admin drafts, super admins approve and publish. */
async function publishPriceFor(productId: string, amountMinor: number, interval = 'one_time') {
  const id = await t.asUser(f.staff.admin, async (tx) => {
    const [row] = await rows<{ id: string }>(
      tx,
      `insert into public.price_records
         (product_id, currency, pricing_model, amount_minor, billing_interval, effective_from, version)
       values ($1, 'NGN', 'flat', $2, $3, $4, 1) returning id`,
      [productId, amountMinor, interval, new Date(Date.now() - DAY).toISOString()],
    );
    return row!.id;
  });
  await t.asUser(f.staff.admin, (tx) =>
    tx.query(`update public.price_records set status = 'pending_approval' where id = $1`, [id]),
  );
  await t.asUser(f.staff.superAdmin, (tx) =>
    tx.query(`update public.price_records set status = 'approved' where id = $1`, [id]),
  );
  await t.asUser(f.staff.superAdmin2, (tx) => tx.query('select private.publish_price_record($1)', [id]));
}

const listedSkus = async () =>
  (await t.asAnon((tx) => rows<{ sku: string }>(tx, 'select sku from public.public_price_list order by sku'))).map(
    (r) => r.sku,
  );

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);

  offerId = await createProduct('OFFER-PKG', 'core_package', { advertised: true });
  addonId = await createProduct('ADDON-PAGE', 'additional_page', { addon: true });
  plainId = await createProduct('PLAIN-PKG', 'core_package');
  for (const id of [offerId, addonId, plainId]) await publishPriceFor(id, 1000);
});

afterAll(async () => {
  await t?.close();
});

describe('advertised offer', () => {
  it('lists the advertised offer only, not other active products with published prices', async () => {
    expect(await listedSkus()).toEqual(['OFFER-PKG']);
  });

  it('keeps the renewal and recurring columns available to the public list', async () => {
    const [row] = await t.asAnon((tx) =>
      rows<Record<string, unknown>>(tx, `select * from public.public_price_list where sku = 'OFFER-PKG'`),
    );
    expect(row).toHaveProperty('renewal_amount_minor');
    expect(row).toHaveProperty('price_valid_until');
  });

  it('never allows an add-on to be advertised', async () => {
    const message = await expectDenied(() =>
      t.asUser(f.staff.admin, (tx) =>
        tx.query('update public.commercial_products set is_advertised = true where id = $1', [addonId]),
      ),
    );
    expect(message).toMatch(/commercial_products_advertised_not_addon/);
    expect(await listedSkus()).toEqual(['OFFER-PKG']);
  });

  it('removes a product from the public list when its status or flag changes', async () => {
    await t.asUser(f.staff.admin, (tx) =>
      tx.query(`update public.commercial_products set status = 'inactive' where id = $1`, [offerId]),
    );
    expect(await listedSkus()).toEqual([]);
    await t.asUser(f.staff.admin, (tx) =>
      tx.query(`update public.commercial_products set status = 'active' where id = $1`, [offerId]),
    );
    expect(await listedSkus()).toEqual(['OFFER-PKG']);

    await t.asUser(f.staff.admin, (tx) =>
      tx.query('update public.commercial_products set is_advertised = false where id = $1', [offerId]),
    );
    expect(await listedSkus()).toEqual([]);
  });

  it('lists a product once it is advertised, and only when it is active with a published price', async () => {
    await t.asUser(f.staff.admin, (tx) =>
      tx.query('update public.commercial_products set is_advertised = true where id = $1', [offerId]),
    );
    await t.asUser(f.staff.admin, (tx) =>
      tx.query('update public.commercial_products set is_advertised = true where id = $1', [plainId]),
    );
    expect(await listedSkus()).toEqual(['OFFER-PKG', 'PLAIN-PKG']);

    const draftOnly = await createProduct('NO-PRICE', 'core_package', { advertised: true });
    expect(draftOnly).toBeTruthy();
    expect(await listedSkus()).toEqual(['OFFER-PKG', 'PLAIN-PKG']);

    await t.asUser(f.staff.admin, (tx) =>
      tx.query('update public.commercial_products set is_advertised = false where id = $1', [plainId]),
    );
  });

  it('only admin staff can change the flag', async () => {
    // Row Level Security hides the products from these actors, so the update matches no row.
    for (const actor of [f.tenantA.owner, f.staff.support, f.staff.operator]) {
      const updated = await t.asUser(actor, (tx) =>
        rows(
          tx,
          'update public.commercial_products set is_advertised = true where id = $1 returning id',
          [plainId],
        ),
      );
      expect(updated).toEqual([]);
    }
    const [plain] = await rows<{ is_advertised: boolean }>(
      t.admin,
      'select is_advertised from public.commercial_products where id = $1',
      [plainId],
    );
    expect(plain!.is_advertised).toBe(false);
    await expectDenied(() =>
      t.asAnon((tx) =>
        tx.query('update public.commercial_products set is_advertised = true where id = $1', [plainId]),
      ),
    );
    expect(await listedSkus()).toEqual(['OFFER-PKG']);
  });

  it('keeps the catalogue tables unreadable to visitors and customers', async () => {
    await expectDenied(() => t.asAnon((tx) => tx.query('select is_advertised from public.commercial_products')));
    const visible = await t.asUser(f.tenantA.owner, (tx) =>
      rows(tx, 'select is_advertised from public.commercial_products'),
    );
    expect(visible).toEqual([]);
  });

  it('audits every change to the flag with the acting staff member', async () => {
    const events = await rows<{ action: string; actor_user_id: string | null; actor_type: string; after: { sku: string } }>(
      t.admin,
      `select action, actor_user_id, actor_type, after from audit.audit_events
        where action in ('offer.advertise', 'offer.unadvertise') order by id`,
    );
    expect(events.length).toBeGreaterThanOrEqual(4);
    expect(events.map((e) => e.action)).toEqual(
      expect.arrayContaining(['offer.advertise', 'offer.unadvertise']),
    );
    for (const e of events) {
      expect(e.actor_type).toBe('staff');
      expect(e.actor_user_id).toBe(f.staff.admin);
    }
    expect(events.some((e) => e.after.sku === 'OFFER-PKG')).toBe(true);
    // Rows that were never advertised produce no event.
    expect(events.some((e) => e.after.sku === 'ADDON-PAGE')).toBe(false);
  });
});
