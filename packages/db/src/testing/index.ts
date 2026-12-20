import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { withActor, type ActorContext, type AssuranceLevel, type Db, type Sql } from '../index.ts';
import { createPgliteDb } from '../pglite.ts';
import { SUPABASE_SHIM_RESTRICTED_SQL, SUPABASE_SHIM_SQL } from './supabase-shim.ts';

export { createFixtures, rows, type Fixtures, type TenantFixture } from './fixtures.ts';

export const MIGRATIONS_DIR = fileURLToPath(
  new URL('../../../../supabase/migrations/', import.meta.url),
);

export async function listMigrations(): Promise<string[]> {
  const files = await readdir(MIGRATIONS_DIR);
  return files.filter((f) => f.endsWith('.sql')).sort();
}

export interface TestDatabase {
  db: Db;
  /** Raw superuser access, for fixtures and assertions about the schema itself. */
  admin: Sql;
  createAuthUser(email: string): Promise<string>;
  as<T>(actor: ActorContext, fn: (tx: Sql) => Promise<T>): Promise<T>;
  /**
   * Acts as a signed-in user. Defaults to an MFA-verified session (aal2) so staff
   * fixtures hold their roles; pass 'aal1' to test password-only sessions.
   */
  asUser<T>(userId: string, fn: (tx: Sql) => Promise<T>, aal?: AssuranceLevel): Promise<T>;
  asAnon<T>(fn: (tx: Sql) => Promise<T>): Promise<T>;
  asService<T>(fn: (tx: Sql) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/**
 * Creates an in-memory Postgres with the Supabase shim and every migration applied.
 * Each call is fully isolated.
 */
export interface TestDatabaseOptions {
  /**
   * Which Supabase platform default to emulate. 'legacy' grants the API roles ALL on new
   * public tables (the long-standing default); 'restricted' grants nothing, as newer
   * projects do. Defaults to 'legacy'.
   */
  platformDefaults?: 'legacy' | 'restricted';
  /** Migration file names to skip (used to compare states before and after a migration). */
  skipMigrations?: string[];
}

export async function createTestDatabase(options: TestDatabaseOptions = {}): Promise<TestDatabase> {
  const pg = await PGlite.create({ extensions: { citext, btree_gist, pg_trgm } });
  await pg.exec(options.platformDefaults === 'restricted' ? SUPABASE_SHIM_RESTRICTED_SQL : SUPABASE_SHIM_SQL);

  for (const file of await listMigrations()) {
    if (options.skipMigrations?.includes(file)) continue;
    const sql = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
    try {
      await pg.exec(sql);
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${(error as Error).message}`, { cause: error });
    }
  }

  const db = createPgliteDb(pg);

  return {
    db,
    admin: db,
    async createAuthUser(email) {
      const { rows } = await db.query<{ id: string }>(
        'insert into auth.users (email) values ($1) returning id',
        [email],
      );
      return rows[0]!.id;
    },
    as: (actor, fn) => withActor(db, actor, fn),
    asUser: (userId, fn, aal = 'aal2') => withActor(db, { kind: 'user', userId, aal }, fn),
    asAnon: (fn) => withActor(db, { kind: 'anonymous' }, fn),
    asService: (fn) => withActor(db, { kind: 'service' }, fn),
    close: () => db.close(),
  };
}

/** Expects fn to be rejected by Postgres, returning the error message. */
export async function expectDenied(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('Expected the database to reject the operation, but it succeeded');
}
