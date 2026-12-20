import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDatabase, rows, type TestDatabase } from '../src/testing/index.ts';

/**
 * Migrations narrow the API roles' privileges, but how much those roles start with depends
 * on the Supabase platform default, which has changed (newer projects grant nothing).
 * Migration 0800 states the privileges outright. These tests prove the result is the same
 * whichever default the project was created with, and that nothing is wider than intended.
 */

const SKIP_0800 = '20261220000800_api_role_grants.sql';

const TABLE_PRIVILEGES = `
  select c.relname as obj, c.relkind as kind, r.rolname as role, a.privilege_type as priv
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    cross join lateral aclexplode(
      coalesce(c.relacl, acldefault((case c.relkind when 'S' then 's' else 'r' end)::"char", c.relowner))
    ) a
    join pg_roles r on r.oid = a.grantee
   where n.nspname in ('public', 'audit')
     and c.relkind in ('r', 'v', 'p', 'S')
     and r.rolname in ('anon', 'authenticated', 'service_role')
     and a.privilege_type <> 'MAINTAIN'
   order by 1, 3, 4`;

const COLUMN_PRIVILEGES = `
  select c.relname || '.' || att.attname as obj, r.rolname as role, a.privilege_type as priv
    from pg_attribute att
    join pg_class c on c.oid = att.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    cross join lateral aclexplode(att.attacl) a
    join pg_roles r on r.oid = a.grantee
   where n.nspname in ('public', 'audit')
     and att.attacl is not null
     and r.rolname in ('anon', 'authenticated', 'service_role')
   order by 1, 2, 3`;

const snapshot = async (t: TestDatabase) => ({
  tables: await rows(t.admin, TABLE_PRIVILEGES),
  columns: await rows(t.admin, COLUMN_PRIVILEGES),
});

let legacy: TestDatabase;
let legacyWithout0800: TestDatabase;
let restricted: TestDatabase;

beforeAll(async () => {
  legacy = await createTestDatabase({ platformDefaults: 'legacy' });
  legacyWithout0800 = await createTestDatabase({ platformDefaults: 'legacy', skipMigrations: [SKIP_0800] });
  restricted = await createTestDatabase({ platformDefaults: 'restricted' });
}, 120_000);

afterAll(async () => {
  await Promise.all([legacy?.close(), legacyWithout0800?.close(), restricted?.close()]);
});

describe('API role privileges', () => {
  it('changes nothing on a project that already has the legacy default grants', async () => {
    expect(await snapshot(legacy)).toEqual(await snapshot(legacyWithout0800));
  });

  it('ends with the same privileges on a project with no default grants', async () => {
    expect(await snapshot(restricted)).toEqual(await snapshot(legacy));
  });

  it('lets the service role use every table, which the seed and server code depend on', async () => {
    const missing = await rows<{ relname: string }>(
      restricted.admin,
      `select c.relname
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind in ('r', 'p')
          and not has_table_privilege('service_role', c.oid, 'select, insert, update, delete')`,
    );
    expect(missing).toEqual([]);
  });

  it('keeps the API roles away from privileges that Row Level Security does not govern', async () => {
    const tooWide = await rows<{ obj: string; role: string; priv: string }>(
      restricted.admin,
      `select * from (${TABLE_PRIVILEGES}) p
        where p.role in ('anon', 'authenticated') and p.priv in ('TRUNCATE', 'REFERENCES', 'TRIGGER')`,
    );
    expect(tooWide).toEqual([]);
  });

  it('gives tables created later the same privileges', async () => {
    const probe = async (t: TestDatabase) => {
      await t.admin.query('create table public.zz_probe (id int primary key generated always as identity)');
      const result = await rows(
        t.admin,
        `select * from (${TABLE_PRIVILEGES}) p where p.obj like 'zz_probe%' order by obj, role, priv`,
      );
      await t.admin.query('drop table public.zz_probe');
      return result;
    };
    expect(await probe(restricted)).toEqual(await probe(legacy));
  });
});
