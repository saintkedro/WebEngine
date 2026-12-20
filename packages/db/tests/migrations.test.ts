import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDatabase, listMigrations, type TestDatabase } from '../src/testing/index.ts';

let t: TestDatabase;

beforeAll(async () => {
  t = await createTestDatabase();
});

afterAll(async () => {
  await t?.close();
});

describe('migrations', () => {
  it('are named with a sortable timestamp prefix', async () => {
    const files = await listMigrations();
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(file).toMatch(/^\d{14}_[a-z0-9_]+\.sql$/);
    }
  });

  it('apply cleanly to an empty database', async () => {
    const { rows } = await t.admin.query<{ n: number }>(
      `select count(*)::int as n from pg_tables where schemaname = 'public'`,
    );
    expect(rows[0]!.n).toBeGreaterThan(10);
  });
});
