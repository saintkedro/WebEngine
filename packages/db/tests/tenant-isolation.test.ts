import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createFixtures,
  createTestDatabase,
  expectDenied,
  rows,
  type Fixtures,
  type TestDatabase,
} from '../src/testing/index.ts';

// Tenant isolation matrix (docs/06). Each test acts as a real Postgres API role
// with JWT claims, exactly as Supabase executes requests, so RLS is what decides.

let t: TestDatabase;
let f: Fixtures;
let orderB: string;
let lineItemB: string;

const TENANT_TABLES = [
  'businesses',
  'business_memberships',
  'impersonation_sessions',
  'quotes',
  'quote_items',
  'orders',
  'order_line_items',
  'entitlements',
  'entitlement_events',
];

beforeAll(async () => {
  t = await createTestDatabase();
  f = await createFixtures(t);

  await t.admin.query(
    `insert into public.feature_definitions (key, kind, description, default_bool)
     values ('payments', 'boolean', 'Online payments', false)`,
  );
  const product = await rows<{ id: string }>(
    t.admin,
    `insert into public.commercial_products (sku, name, category, status)
     values ('TEST-PAYMENTS', 'Payments add-on', 'payment_integration', 'active') returning id`,
  );
  const order = await rows<{ id: string }>(
    t.admin,
    `insert into public.orders (business_id, currency, subtotal_minor, total_minor, totals_snapshot, status)
     values ($1, 'NGN', 100, 100, '{}', 'paid') returning id`,
    [f.tenantB.businessId],
  );
  orderB = order[0]!.id;
  const line = await rows<{ id: string }>(
    t.admin,
    `insert into public.order_line_items
       (order_id, business_id, product_id, product_snapshot, price_snapshot, quantity,
        unit_amount_minor, line_total_minor, billing_interval)
     values ($1, $2, $3, '{"grants":[{"feature_key":"payments","bool_value":true}]}', '{}', 1, 100, 100, 'one_time')
     returning id`,
    [orderB, f.tenantB.businessId, product[0]!.id],
  );
  lineItemB = line[0]!.id;
  await t.asService((tx) =>
    tx.query('select private.grant_entitlements_for_line_item($1)', [lineItemB]),
  );
});

afterAll(async () => {
  await t?.close();
});

const visibleBusinesses = (userId: string) =>
  t.asUser(userId, async (tx) =>
    (await rows<{ id: string }>(tx, 'select id from public.businesses order by id')).map((r) => r.id),
  );

describe('business visibility', () => {
  it('members see only their own business', async () => {
    for (const member of ['owner', 'editor', 'viewer'] as const) {
      expect(await visibleBusinesses(f.tenantA[member])).toEqual([f.tenantA.businessId]);
      expect(await visibleBusinesses(f.tenantB[member])).toEqual([f.tenantB.businessId]);
    }
  });

  it('pending invitees, outsiders and inactive staff see nothing', async () => {
    expect(await visibleBusinesses(f.tenantA.pendingInvitee)).toEqual([]);
    expect(await visibleBusinesses(f.outsider)).toEqual([]);
    expect(await visibleBusinesses(f.staff.inactiveAdmin)).toEqual([]);
  });

  it('active staff see every business', async () => {
    const all = [f.tenantA.businessId, f.tenantB.businessId].sort();
    expect(await visibleBusinesses(f.staff.support)).toEqual(all);
  });

  it('anonymous visitors cannot read any tenant table', async () => {
    for (const table of TENANT_TABLES) {
      const message = await expectDenied(() =>
        t.asAnon((tx) => tx.query(`select * from public.${table}`)),
      );
      expect(message, table).toMatch(/permission denied/);
    }
  });
});

describe('business writes', () => {
  const rename = (userId: string, businessId: string, name: string) =>
    t.asUser(userId, async (tx) =>
      (
        await rows(tx, 'update public.businesses set display_name = $1 where id = $2 returning id', [
          name,
          businessId,
        ])
      ).length,
    );

  it('owners and editors can edit their own profile; viewers cannot', async () => {
    expect(await rename(f.tenantA.owner, f.tenantA.businessId, 'Business A Ltd')).toBe(1);
    expect(await rename(f.tenantA.editor, f.tenantA.businessId, 'Business A Limited')).toBe(1);
    expect(await rename(f.tenantA.viewer, f.tenantA.businessId, 'Viewer Rename')).toBe(0);
  });

  it('nobody can edit another tenant', async () => {
    expect(await rename(f.tenantA.owner, f.tenantB.businessId, 'Hijacked')).toBe(0);
    expect(await rename(f.outsider, f.tenantB.businessId, 'Hijacked')).toBe(0);
    expect(await rename(f.staff.admin, f.tenantB.businessId, 'Staff Edit')).toBe(0);
  });

  it('customers cannot change status, slug or settings', async () => {
    for (const column of ["status = 'active'", "slug = 'taken'", `settings = '{"x":1}'`]) {
      const message = await expectDenied(() =>
        t.asUser(f.tenantA.owner, (tx) =>
          tx.query(`update public.businesses set ${column} where id = $1`, [f.tenantA.businessId]),
        ),
      );
      expect(message).toMatch(/permission denied/);
    }
  });

  it('customers cannot create, delete or grant themselves memberships', async () => {
    await expectDenied(() =>
      t.asUser(f.tenantA.owner, (tx) =>
        tx.query(`insert into public.businesses (slug, display_name) values ('rogue', 'Rogue')`),
      ),
    );
    await expectDenied(() =>
      t.asUser(f.tenantA.owner, (tx) =>
        tx.query('delete from public.businesses where id = $1', [f.tenantA.businessId]),
      ),
    );
    await expectDenied(() =>
      t.asUser(f.outsider, (tx) =>
        tx.query(
          `insert into public.business_memberships (business_id, user_id, role, accepted_at)
           values ($1, $2, 'owner', now())`,
          [f.tenantB.businessId, f.outsider],
        ),
      ),
    );
    await expectDenied(() =>
      t.asUser(f.tenantA.editor, (tx) =>
        tx.query(`update public.business_memberships set role = 'owner' where user_id = $1`, [
          f.tenantA.editor,
        ]),
      ),
    );
  });

  it('customers cannot make themselves staff', async () => {
    await expectDenied(() =>
      t.asUser(f.outsider, (tx) =>
        tx.query(
          `insert into public.staff_profiles (user_id, role, display_name) values ($1, 'super_admin', 'Me')`,
          [f.outsider],
        ),
      ),
    );
  });
});

describe('memberships', () => {
  it('owners see their whole team; editors see only themselves', async () => {
    const ownerView = await t.asUser(f.tenantA.owner, (tx) =>
      rows(tx, 'select user_id from public.business_memberships'),
    );
    expect(ownerView).toHaveLength(4);
    const editorView = await t.asUser(f.tenantA.editor, (tx) =>
      rows<{ user_id: string }>(tx, 'select user_id from public.business_memberships'),
    );
    expect(editorView.map((r) => r.user_id)).toEqual([f.tenantA.editor]);
  });

  it('an invitee can accept only their own invitation', async () => {
    const accepted = await t.asUser(f.tenantB.pendingInvitee, (tx) =>
      rows(
        tx,
        `update public.business_memberships set accepted_at = now()
          where business_id = $1 returning user_id`,
        [f.tenantB.businessId],
      ),
    );
    expect(accepted).toEqual([{ user_id: f.tenantB.pendingInvitee }]);
    expect(await visibleBusinesses(f.tenantB.pendingInvitee)).toEqual([f.tenantB.businessId]);
  });
});

describe('commercial records', () => {
  it('orders, line items and entitlements are visible only to their tenant', async () => {
    for (const table of ['orders', 'order_line_items', 'entitlements', 'entitlement_events']) {
      const fromA = await t.asUser(f.tenantA.owner, (tx) => rows(tx, `select * from public.${table}`));
      const fromB = await t.asUser(f.tenantB.viewer, (tx) => rows(tx, `select * from public.${table}`));
      expect(fromA, table).toEqual([]);
      expect(fromB.length, table).toBeGreaterThan(0);
    }
  });

  it('customers cannot create orders or grant entitlements', async () => {
    await expectDenied(() =>
      t.asUser(f.tenantA.owner, (tx) =>
        tx.query(
          `insert into public.orders (business_id, currency, subtotal_minor, total_minor, totals_snapshot, status)
           values ($1, 'NGN', 0, 0, '{}', 'paid')`,
          [f.tenantA.businessId],
        ),
      ),
    );
    await expectDenied(() =>
      t.asUser(f.tenantA.owner, (tx) =>
        tx.query(
          `insert into public.entitlements (business_id, feature_key, bool_value, source_type)
           values ($1, 'payments', true, 'subscription')`,
          [f.tenantA.businessId],
        ),
      ),
    );
    await expectDenied(() =>
      t.asUser(f.tenantB.owner, (tx) =>
        tx.query('select private.grant_entitlements_for_line_item($1)', [lineItemB]),
      ),
    );
  });

  it('effective entitlements are readable by members and refused to other tenants', async () => {
    const value = await t.asUser(f.tenantB.viewer, async (tx) => {
      const r = await rows<{ v: { enabled: boolean } }>(
        tx,
        `select private.effective_entitlement($1, 'payments') as v`,
        [f.tenantB.businessId],
      );
      return r[0]!.v;
    });
    expect(value.enabled).toBe(true);
    await expectDenied(() =>
      t.asUser(f.tenantA.owner, (tx) =>
        tx.query(`select private.effective_entitlement($1, 'payments')`, [f.tenantB.businessId]),
      ),
    );
  });

  it('placed orders are immutable even for the service role', async () => {
    await expectDenied(() =>
      t.asService((tx) => tx.query('update public.orders set total_minor = 1 where id = $1', [orderB])),
    );
    await expectDenied(() =>
      t.asService((tx) => tx.query('delete from public.orders where id = $1', [orderB])),
    );
  });
});

describe('catalogue visibility', () => {
  it('customers and visitors cannot read the raw catalogue', async () => {
    const asCustomer = await t.asUser(f.tenantA.owner, (tx) =>
      rows(tx, 'select * from public.commercial_products'),
    );
    expect(asCustomer).toEqual([]);
    await expectDenied(() => t.asAnon((tx) => tx.query('select * from public.price_records')));
    await expectDenied(() => t.asAnon((tx) => tx.query('select * from public.platform_settings')));
  });

  it('everyone can read the public price list view', async () => {
    await t.asAnon((tx) => tx.query('select * from public.public_price_list'));
    await t.asUser(f.outsider, (tx) => tx.query('select * from public.public_price_list'));
  });
});

describe('audit trail', () => {
  it('owners read their own audit events only; editors read none', async () => {
    await t.asUser(f.tenantA.owner, (tx) => tx.query(`select private.log_audit('business.note', $1)`, [f.tenantA.businessId]));
    await t.asUser(f.tenantB.owner, (tx) => tx.query(`select private.log_audit('business.note', $1)`, [f.tenantB.businessId]));
    const ownerEvents = await t.asUser(f.tenantA.owner, (tx) =>
      rows<{ business_id: string }>(tx, 'select business_id from audit.audit_events'),
    );
    expect(ownerEvents.length).toBeGreaterThan(0);
    expect(new Set(ownerEvents.map((e) => e.business_id))).toEqual(new Set([f.tenantA.businessId]));
    const editorEvents = await t.asUser(f.tenantA.editor, (tx) =>
      rows(tx, 'select * from audit.audit_events'),
    );
    expect(editorEvents).toEqual([]);
  });

  it('customers cannot write events into another tenant’s trail', async () => {
    await expectDenied(() =>
      t.asUser(f.tenantA.owner, (tx) =>
        tx.query(`select private.log_audit('business.forged', $1)`, [f.tenantB.businessId]),
      ),
    );
  });

  it('is append-only for everyone', async () => {
    await expectDenied(() =>
      t.asService((tx) => tx.query(`update audit.audit_events set action = 'x.y'`)),
    );
    await expectDenied(() => t.asService((tx) => tx.query('delete from audit.audit_events')));
    await expectDenied(() => t.admin.query('delete from audit.audit_events'));
  });

  it('records the actor from the session, not from parameters', async () => {
    const [event] = await t.asUser(f.tenantA.owner, (tx) =>
      rows<{ actor_user_id: string; actor_type: string }>(
        tx,
        `select actor_user_id, actor_type from audit.audit_events
          where action = 'business.note' and business_id = $1`,
        [f.tenantA.businessId],
      ),
    );
    expect(event).toEqual({ actor_user_id: f.tenantA.owner, actor_type: 'customer' });
  });
});

describe('staff multi-factor authentication', () => {
  it('staff without an MFA-verified session hold no staff privileges', async () => {
    const seen = await t.asUser(
      f.staff.superAdmin,
      (tx) => rows(tx, 'select id from public.businesses'),
      'aal1',
    );
    expect(seen).toEqual([]);
    await expectDenied(() =>
      t.asUser(
        f.staff.admin,
        (tx) =>
          tx.query(`select private.start_impersonation($1, 'Password-only session attempt', 'edit')`, [
            f.tenantA.businessId,
          ]),
        'aal1',
      ),
    );
  });

  it('customers do not need MFA to use their own business', async () => {
    const seen = await t.asUser(
      f.tenantA.owner,
      (tx) => rows<{ id: string }>(tx, 'select id from public.businesses'),
      'aal1',
    );
    expect(seen.map((r) => r.id)).toEqual([f.tenantA.businessId]);
  });
});

describe('staff impersonation', () => {
  it('support staff cannot start an edit session', async () => {
    const message = await expectDenied(() =>
      t.asUser(f.staff.support, (tx) =>
        tx.query(`select private.start_impersonation($1, 'Customer asked for help', 'edit')`, [
          f.tenantA.businessId,
        ]),
      ),
    );
    expect(message).toMatch(/requires admin/);
  });

  it('customers cannot impersonate', async () => {
    await expectDenied(() =>
      t.asUser(f.tenantA.owner, (tx) =>
        tx.query(`select private.start_impersonation($1, 'Looking around B', 'read_only')`, [
          f.tenantB.businessId,
        ]),
      ),
    );
  });

  it('a read-only session grants no write access', async () => {
    await t.asUser(f.staff.support, (tx) =>
      tx.query(`select private.start_impersonation($1, 'Investigating ticket 42', 'read_only')`, [
        f.tenantA.businessId,
      ]),
    );
    const updated = await t.asUser(f.staff.support, (tx) =>
      rows(tx, `update public.businesses set city = 'Abuja' where id = $1 returning id`, [
        f.tenantA.businessId,
      ]),
    );
    expect(updated).toEqual([]);
  });

  it('an admin edit session is scoped to one business and ends cleanly', async () => {
    const session = await t.asUser(f.staff.admin, async (tx) => {
      const r = await rows<{ id: string }>(
        tx,
        `select private.start_impersonation($1, 'Fixing contact details on request', 'edit', 15) as id`,
        [f.tenantA.businessId],
      );
      return r[0]!.id;
    });

    const edit = (businessId: string) =>
      t.asUser(f.staff.admin, (tx) =>
        rows(tx, `update public.businesses set city = 'Lagos' where id = $1 returning id`, [businessId]),
      );

    expect(await edit(f.tenantA.businessId)).toHaveLength(1);
    expect(await edit(f.tenantB.businessId)).toEqual([]);

    await t.asUser(f.staff.admin, (tx) => tx.query('select private.end_impersonation($1)', [session]));
    expect(await edit(f.tenantA.businessId)).toEqual([]);

    const trail = await rows<{ action: string }>(
      t.admin,
      `select action from audit.audit_events where impersonation_session_id = $1 order by id`,
      [session],
    );
    expect(trail.map((e) => e.action)).toEqual(['impersonation.start', 'impersonation.end']);
  });
});
