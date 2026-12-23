import type { Sql } from '../index.ts';
import type { TestDatabase } from './index.ts';

export interface TenantFixture {
  businessId: string;
  owner: string;
  editor: string;
  viewer: string;
  /** Invited but has not accepted: must have no access. */
  pendingInvitee: string;
}

export interface Fixtures {
  staff: {
    support: string;
    operator: string;
    admin: string;
    superAdmin: string;
    superAdmin2: string;
    inactiveAdmin: string;
  };
  tenantA: TenantFixture;
  tenantB: TenantFixture;
  /** Signed in, but with no memberships and no staff role. */
  outsider: string;
}

async function createTenant(t: TestDatabase, label: string): Promise<TenantFixture> {
  const owner = await t.createAuthUser(`owner-${label}@example.test`);
  const editor = await t.createAuthUser(`editor-${label}@example.test`);
  const viewer = await t.createAuthUser(`viewer-${label}@example.test`);
  const pendingInvitee = await t.createAuthUser(`pending-${label}@example.test`);

  const { rows: created } = await t.admin.query<{ id: string }>(
    'insert into public.businesses (display_name, slug, created_by) values ($1, $2, $3) returning id',
    [`Business ${label.toUpperCase()}`, `business-${label}`, owner],
  );
  const businessId = created[0]!.id;

  await t.admin.query(
    `insert into public.business_memberships (business_id, user_id, role, invited_by, accepted_at)
     values ($1, $6, 'owner', $6, now()), ($1, $2, 'editor', $5, now()), ($1, $3, 'viewer', $5, now()),
            ($1, $4, 'viewer', $5, null)`,
    [businessId, editor, viewer, pendingInvitee, owner, owner],
  );

  return { businessId, owner, editor, viewer, pendingInvitee };
}

async function createStaff(
  t: TestDatabase,
  role: string,
  label: string,
  active = true,
): Promise<string> {
  const id = await t.createAuthUser(`${label}@eds.test`);
  await t.admin.query(
    `insert into public.staff_profiles (user_id, role, display_name, active) values ($1, $2, $3, $4)`,
    [id, role, label, active],
  );
  return id;
}

/** Fixture data for security tests. Written directly as superuser; not a seed. */
export async function createFixtures(t: TestDatabase): Promise<Fixtures> {
  const staff = {
    support: await createStaff(t, 'support', 'support'),
    operator: await createStaff(t, 'operator', 'operator'),
    admin: await createStaff(t, 'admin', 'admin'),
    superAdmin: await createStaff(t, 'super_admin', 'super-admin'),
    superAdmin2: await createStaff(t, 'super_admin', 'super-admin-2'),
    inactiveAdmin: await createStaff(t, 'admin', 'inactive-admin', false),
  };
  const tenantA = await createTenant(t, 'a');
  const tenantB = await createTenant(t, 'b');
  const outsider = await t.createAuthUser('outsider@example.test');
  return { staff, tenantA, tenantB, outsider };
}

export async function rows<Row = Record<string, unknown>>(
  tx: Sql,
  text: string,
  params?: unknown[],
): Promise<Row[]> {
  return (await tx.query<Row>(text, params)).rows;
}
