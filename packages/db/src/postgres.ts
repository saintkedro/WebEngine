import postgres from 'postgres';
import type { Db, QueryResult, Sql } from './index.ts';

export interface PostgresDbOptions {
  /** Postgres connection string. Server-side only; never expose to the browser. */
  url: string;
  /** Maximum pooled connections for this process. */
  max?: number;
}

type Executor = Pick<postgres.Sql, 'unsafe'>;

function wrap(executor: Executor): Sql {
  return {
    async query<Row>(text: string, params: unknown[] = []): Promise<QueryResult<Row>> {
      const rows = await executor.unsafe(text, params as postgres.ParameterOrJSON<never>[]);
      return { rows: Array.from(rows) as Row[] };
    },
  };
}

/**
 * Database adapter for Supabase Postgres. Prepared statements are disabled so the
 * adapter works through Supabase's transaction-mode connection pooler.
 */
export function createPostgresDb(options: PostgresDbOptions): Db {
  const sql = postgres(options.url, {
    max: options.max ?? 5,
    prepare: false,
    idle_timeout: 20,
  });

  return {
    ...wrap(sql),
    async transaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T> {
      return (await sql.begin((tx) => fn(wrap(tx)))) as T;
    },
    async close() {
      await sql.end({ timeout: 5 });
    },
  };
}
