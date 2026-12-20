import 'server-only';
import { withActor, type ActorContext, type Db, type Sql } from '@eds/db';
import { createPostgresDb } from '@eds/db/postgres';
import { env } from './env.ts';

// Server-side database access. Every query runs through withActor so Postgres RLS
// sees the real caller. The service actor is for trusted server work only.

const globalForDb = globalThis as unknown as { edsDb?: Db };

export function isDatabaseConfigured(): boolean {
  return Boolean(env().DATABASE_URL);
}

function db(): Db {
  const url = env().DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }
  globalForDb.edsDb ??= createPostgresDb({ url, max: 5 });
  return globalForDb.edsDb;
}

export function runAs<T>(actor: ActorContext, fn: (tx: Sql) => Promise<T>): Promise<T> {
  return withActor(db(), actor, fn);
}
