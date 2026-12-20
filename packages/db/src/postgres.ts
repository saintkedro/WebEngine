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
 * JSON parameters. By convention (and as PGlite behaves) callers pass JSON as already
 * serialised text, for example `$1::jsonb` with `JSON.stringify(value)`. postgres.js would
 * serialise that string a second time for json and jsonb parameters, storing a JSON string
 * instead of the object. Strings are passed through; anything else is serialised.
 */
export const jsonParameterType = {
  to: 114,
  from: [114, 3802],
  serialize: (value: unknown): string => (typeof value === 'string' ? value : JSON.stringify(value)),
  parse: (text: string): unknown => JSON.parse(text),
};

/**
 * Database adapter for Supabase Postgres. Prepared statements are disabled so the
 * adapter works through Supabase's transaction-mode connection pooler.
 */
export function createPostgresDb(options: PostgresDbOptions): Db {
  const sql = postgres(options.url, {
    max: options.max ?? 5,
    prepare: false,
    idle_timeout: 20,
    types: { json: jsonParameterType },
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
