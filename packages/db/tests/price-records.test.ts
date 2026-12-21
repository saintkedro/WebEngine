import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createFixtures,
  createTestDatabase,
  expectDenied,
  rows,
  type Fixtures,
  type TestDatabase,
} from '../src/testing/index.ts';

// Database-enforced price governance (docs/08). These rules hold even if the
// service layer is bypassed. Amounts here are arbitrary test values, not prices.

let t: TestDatabase;
let f: Fixtures;
let productId: string;
let version = 0;

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY).toISOString();

async function createDraft(
  actor: string,
  amountMinor: number,
  effectiveFrom: string,
  extra: { promotional?: boolean; effectiveTo?: string } = {},
): Promise<string> {
  version += 1;
  return t.asUser(actor, async (tx) => {
    const [row] = await rows<{ id: string }>(
      tx,
      `insert into public.price_records
         (product_id, currency, pricing_model, amount_minor, billing_interval,
          effective_from, effective_to, is_promotional, version)
       values ($1, 'NGN', 'flat', $2, 'one_time', $3, $4, $5, $6) returning id`,
      [productId, amountMinor, effectiveFrom, extra.effectiveTo ?? null, extra.promotional ?? false, version],
    );
    return row!.id;
  });
}

const setStatus = (actor: string, id: string, status: string) =>
  t.asUser(actor, (tx) => tx.query('update public.price_records set status = $1 where id = $2', [status, id]));

const publish = (actor: string, id: string) =>
  t.asUser(actor, (tx) => tx.query('select private.publish_price_record($1)', [id]));

/** Draft by admin, submitted by admin, approved by superAdmin, published by superAdmin2. */
async function publishedPrice(amountMinor: number, effectiveFrom: string, promotional = false, effectiveTo?: string) {
  const id = await createDraft(f.staff.admin, amountMinor, effectiveFrom, { promotional, effectiveTo });
  await setStatus(f.staff.admin, id, 'pending_approval');
  await setStatus(f.staff.superAdmin, id, 'approved');
  await publish(f.staff.superAdmin2, id);
  return id;
}

const statusOf = async (id: string) =>
  (await rows<{ status: string; effective_to: string | null }>(
    t.admin,
    'select status, effective_to from public.price_records where id = $1',
    [id],
  ))[0]!;

const listedAmounts = async () =>
  (
    await t.asAnon((tx) =>
      rows<{ amount_minor: string | number; is_promotional: boolean }>(
        tx,
        'select amount_minor, is_promotional from public.public_price_list where product_id = $1',
        [productId],
      ),
    )
  ).map((r) => Number(r.amount_minor));

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);
  productId = await t.asUser(f.staff.admin, async (tx) => {
    const [row] = await rows<{ id: string }>(
      tx,
      `insert into public.commercial_products (sku, name, category, status, is_advertised)
       values ('TEST-CORE', 'Test core package', 'core_package', 'active', true) returning id`,
    );
    return row!.id;
  });
});

afterAll(async () => {
  await t?.close();
});

describe('price record governance', () => {
  it('only staff admins can create price drafts', async () => {
    for (const actor of [f.tenantA.owner, f.staff.support, f.staff.operator]) {
      await expectDenied(() => createDraft(actor, 100, daysFromNow(-30)));
    }
    await expectDenied(() => t.asAnon((tx) => tx.query('insert into public.price_records default values')));
  });

  it('price records must start as drafts', async () => {
    const message = await expectDenied(() =>
      t.asUser(f.staff.superAdmin, (tx) =>
        tx.query(
          `insert into public.price_records
             (product_id, currency, pricing_model, amount_minor, billing_interval, effective_from, version, status)
           values ($1, 'NGN', 'flat', 100, 'one_time', now(), 999, 'published')`,
          [productId],
        ),
      ),
    );
    expect(message).toMatch(/must be created as drafts/);
  });

  it('approval requires a super admin', async () => {
    const id = await createDraft(f.staff.admin, 100, daysFromNow(-30));
    await setStatus(f.staff.admin, id, 'pending_approval');
    expect(await expectDenied(() => setStatus(f.staff.admin, id, 'approved'))).toMatch(/super_admin/);
  });

  it('enforces four-eyes: authors and submitters cannot approve', async () => {
    const id = await createDraft(f.staff.superAdmin, 100, daysFromNow(-30));
    await setStatus(f.staff.superAdmin, id, 'pending_approval');
    expect(await expectDenied(() => setStatus(f.staff.superAdmin, id, 'approved'))).toMatch(/four-eyes/);
  });

  it('four-eyes survives a withdraw, edit and resubmit cycle', async () => {
    const id = await createDraft(f.staff.admin, 100, daysFromNow(-30));
    await setStatus(f.staff.admin, id, 'pending_approval');
    await setStatus(f.staff.admin, id, 'draft');
    await t.asUser(f.staff.superAdmin, (tx) =>
      tx.query('update public.price_records set amount_minor = 1 where id = $1', [id]),
    );
    await setStatus(f.staff.admin, id, 'pending_approval');
    // superAdmin edited the content, so superAdmin may not approve it.
    expect(await expectDenied(() => setStatus(f.staff.superAdmin, id, 'approved'))).toMatch(/four-eyes/);
    await setStatus(f.staff.superAdmin2, id, 'approved');
  });

  it('created_by cannot be forged', async () => {
    const id = await createDraft(f.staff.admin, 100, daysFromNow(-30));
    await t.asUser(f.staff.admin, (tx) =>
      tx.query('update public.price_records set created_by = $1 where id = $2', [f.staff.superAdmin2, id]),
    );
    const [row] = await rows<{ created_by: string }>(
      t.admin,
      'select created_by from public.price_records where id = $1',
      [id],
    );
    expect(row!.created_by).toBe(f.staff.admin);
  });

  it('publication requires a super admin', async () => {
    const id = await createDraft(f.staff.admin, 100, daysFromNow(-30));
    await setStatus(f.staff.admin, id, 'pending_approval');
    await setStatus(f.staff.superAdmin, id, 'approved');
    expect(await expectDenied(() => publish(f.staff.admin, id))).toMatch(/super_admin/);
  });

  it('rejects illegal transitions', async () => {
    const id = await createDraft(f.staff.admin, 100, daysFromNow(-30));
    expect(await expectDenied(() => setStatus(f.staff.superAdmin, id, 'published'))).toMatch(
      /illegal price status transition/,
    );
  });

  it('publishes, supersedes and freezes price versions', async () => {
    const v1 = await publishedPrice(1000, daysFromNow(-20));
    expect(await listedAmounts()).toEqual([1000]);

    await expectDenied(() =>
      t.asUser(f.staff.superAdmin, (tx) =>
        tx.query('update public.price_records set amount_minor = 1 where id = $1', [v1]),
      ),
    );
    await expectDenied(() =>
      t.asUser(f.staff.superAdmin, (tx) => tx.query('delete from public.price_records where id = $1', [v1])),
    );
    await expectDenied(() =>
      t.asService((tx) => tx.query('update public.price_records set amount_minor = 1 where id = $1', [v1])),
    );
    await expectDenied(() => t.asUser(f.staff.admin, (tx) =>
      tx.query(`update public.price_records set effective_to = now() where id = $1`, [v1]),
    ));

    const v2 = await publishedPrice(1200, daysFromNow(-5));
    const old = await statusOf(v1);
    expect(old.status).toBe('superseded');
    expect(old.effective_to).not.toBeNull();
    expect((await statusOf(v2)).status).toBe('published');
    expect(await listedAmounts()).toEqual([1200]);
  });

  it('refuses a new version that does not start after the current one', async () => {
    const message = await expectDenied(() => publishedPrice(900, daysFromNow(-10)));
    expect(message).toMatch(/must take effect after the current price/);
  });

  it('prevents overlapping standard prices at the database level', async () => {
    const id = await createDraft(f.staff.admin, 1, daysFromNow(-3), { effectiveTo: daysFromNow(-2) });
    await setStatus(f.staff.admin, id, 'pending_approval');
    await setStatus(f.staff.superAdmin, id, 'approved');
    // Bypass publish_price_record's supersede logic to hit the exclusion constraint directly.
    const message = await expectDenied(() => setStatus(f.staff.superAdmin2, id, 'published'));
    expect(message).toMatch(/price_records_no_overlap|conflicting key/);
  });

  it('lets an active promotion take precedence, then lapse', async () => {
    await publishedPrice(999, daysFromNow(-1), true, daysFromNow(7));
    expect(await listedAmounts()).toEqual([999]);
    const resolved = await t.asService((tx) =>
      rows<{ amount_minor: string | number }>(
        tx,
        `select amount_minor from private.resolve_price($1, 'NGN', 'one_time', $2)`,
        [productId, daysFromNow(10)],
      ),
    );
    expect(Number(resolved[0]!.amount_minor)).toBe(1200);
  });

  it('keeps the pricing resolver away from API roles', async () => {
    await expectDenied(() =>
      t.asUser(f.staff.superAdmin, (tx) =>
        tx.query(`select * from private.resolve_price($1, 'NGN', 'one_time')`, [productId]),
      ),
    );
  });

  it('records publication in the audit trail with the acting staff member', async () => {
    const events = await rows<{ actor_user_id: string; actor_type: string }>(
      t.admin,
      `select actor_user_id, actor_type from audit.audit_events where action = 'price.publish'`,
    );
    expect(events.length).toBeGreaterThan(0);
    for (const e of events) {
      expect(e).toEqual({ actor_user_id: f.staff.superAdmin2, actor_type: 'staff' });
    }
  });
});
