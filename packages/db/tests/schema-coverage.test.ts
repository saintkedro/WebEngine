import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDatabase, rows, type TestDatabase } from '../src/testing/index.ts';

// Structural guarantees that must hold for every table and function, present and
// future. A new table without RLS or a new definer function without a pinned
// search_path fails CI here before it can reach production.

/** Views exposed to API roles. Each entry needs a documented reason. */
const REVIEWED_VIEWS = new Set([
  // Owner-privileged by design: the only path for visitors to read prices (docs/08).
  'public.public_price_list',
  // Owner-privileged by design: published themes and their manifests for the public
  // catalogue. The theme tables themselves stay staff-only (ADR-0007).
  'public.public_theme_catalogue',
  // Security-barrier view: staff see all events; clients see only client-visible events of
  // their own businesses, with client labels (ADR-0009).
  'public.project_timeline',
]);

/** private.* functions anonymous visitors may execute (pure lookups on auth.uid()). */
const ANON_EXECUTABLE = new Set([
  'has_business_role',
  'is_staff',
  'my_business_ids',
  'session_is_mfa',
  'staff_role',
]);

/** private.* functions signed-in users may execute. Each enforces its own checks. */
const AUTHENTICATED_EXECUTABLE = new Set([
  ...ANON_EXECUTABLE,
  'effective_entitlement',
  'end_impersonation',
  'log_audit',
  'publish_price_record',
  'setting_bool',
  'start_impersonation',
  // Workflow spine (migration 0010). Each checks the caller itself.
  'add_task',
  'assign_task',
  'close_task',
  'create_project',
  'fund_project_prototype',
  'hold_project',
  'link_project_business',
  'publish_workflow_version',
  'record_project_approval',
  'set_project_owner',
  'transition_project',
  // Provisioning (migration 0011). Staff functions check the role; acceptance uses auth.users.
  'accept_my_invitations',
  'provision_business',
  'record_invitation_delivery',
  'reissue_owner_invitation',
]);

let t: TestDatabase;

beforeAll(async () => {
  t = await createTestDatabase();
});

afterAll(async () => {
  await t?.close();
});

describe('schema coverage', () => {
  it('enables row level security on every table exposed to the API', async () => {
    const missing = await rows<{ name: string }>(
      t.admin,
      `select n.nspname || '.' || c.relname as name
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p') and n.nspname in ('public', 'audit')
          and not c.relrowsecurity`,
    );
    expect(missing).toEqual([]);
  });

  it('gives every table at least one policy', async () => {
    const missing = await rows<{ name: string }>(
      t.admin,
      `select n.nspname || '.' || c.relname as name
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p') and n.nspname in ('public', 'audit')
          and not exists (select 1 from pg_policy p where p.polrelid = c.oid)`,
    );
    expect(missing).toEqual([]);
  });

  it('grants API roles no privileges that bypass row level security', async () => {
    const found = await rows<{ grant: string }>(
      t.admin,
      `select r.rolname || ' ' || p.priv || ' ' || n.nspname || '.' || c.relname as grant
         from pg_class c
         join pg_namespace n on n.oid = c.relnamespace
         cross join (values ('anon'), ('authenticated')) as r(rolname)
         cross join (values ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as p(priv)
        where c.relkind in ('r', 'p') and n.nspname in ('public', 'audit')
          and has_table_privilege(r.rolname, c.oid, p.priv)`,
    );
    expect(found).toEqual([]);
  });

  it('only exposes reviewed views', async () => {
    const views = await rows<{ name: string }>(
      t.admin,
      `select schemaname || '.' || viewname as name from pg_views
        where schemaname in ('public', 'audit')`,
    );
    for (const { name } of views) {
      expect(REVIEWED_VIEWS, `unreviewed view ${name}`).toContain(name);
    }
  });

  it('pins search_path on every security definer function', async () => {
    const unpinned = await rows<{ name: string }>(
      t.admin,
      `select n.nspname || '.' || p.proname as name
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname in ('public', 'private', 'audit') and p.prosecdef
          and not exists (
            select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%'
          )`,
    );
    expect(unpinned).toEqual([]);
  });

  it('defines no functions in the public schema', async () => {
    const found = await rows<{ name: string }>(
      t.admin,
      `select p.proname as name
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and not exists (
            select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e'
          )`,
    );
    expect(found).toEqual([]);
  });

  it.each([
    ['anon', ANON_EXECUTABLE],
    ['authenticated', AUTHENTICATED_EXECUTABLE],
  ])('limits which private functions %s can execute', async (role, allowed) => {
    const executable = await rows<{ name: string }>(
      t.admin,
      `select distinct p.proname as name
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'private' and p.prokind = 'f'
          and has_function_privilege($1, p.oid, 'EXECUTE')
        order by 1`,
      [role],
    );
    expect(executable.map((r) => r.name).sort()).toEqual([...allowed].sort());
  });
});
