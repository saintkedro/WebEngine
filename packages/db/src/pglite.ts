import type { PGlite, Transaction } from '@electric-sql/pglite';
import type { Db, QueryResult, Sql } from './index.ts';

function wrap(executor: PGlite | Transaction): Sql {
  return {
    async query<Row>(text: string, params: unknown[] = []): Promise<QueryResult<Row>> {
      const result = await executor.query<Row>(text, params);
      return { rows: result.rows };
    },
  };
}

/** Database adapter for PGlite (embedded Postgres), used by tests and local tooling. */
export function createPgliteDb(pg: PGlite): Db {
  return {
    ...wrap(pg),
    async transaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T> {
      return pg.transaction((tx) => fn(wrap(tx)));
    },
    async close() {
      await pg.close();
    },
  };
}
