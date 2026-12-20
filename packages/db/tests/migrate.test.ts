import { describe, expect, it } from 'vitest';
import { DEFAULT_MIGRATIONS_DIR, normaliseSql, planMigrations, readMigrationFiles } from '../src/migrate.ts';
import { MIGRATIONS_DIR } from '../src/testing/index.ts';

const file = (version: string, sql = 'select 1;') => ({ version, name: `m${version}`, file: `${version}_m.sql`, sql });

describe('migration planning', () => {
  it('reads the real migrations in order with unique versions', async () => {
    const files = await readMigrationFiles();
    expect(files.length).toBeGreaterThan(0);
    expect(files.map((f) => f.version)).toEqual([...files.map((f) => f.version)].sort());
    expect(DEFAULT_MIGRATIONS_DIR.replace(/\\/g, '/')).toBe(MIGRATIONS_DIR.replace(/\\/g, '/'));
  });

  it('applies only what is pending', () => {
    const files = [file('20260101000000'), file('20260102000000')];
    const plan = planMigrations(files, [{ version: '20260101000000', statements: ['select 1;'] }]);
    expect(plan.pending.map((m) => m.version)).toEqual(['20260102000000']);
    expect(plan.alreadyApplied).toEqual(['20260101000000']);
    expect(plan.changed).toEqual([]);
  });

  it('flags a migration edited after it was applied, ignoring line endings', () => {
    const files = [file('20260101000000', 'select 2;'), file('20260102000000', 'select 1;\nselect 3;')];
    const plan = planMigrations(files, [
      { version: '20260101000000', statements: ['select 1;'] },
      { version: '20260102000000', statements: ['select 1;\r\nselect 3;'] },
    ]);
    expect(plan.changed).toEqual(['20260101000000']);
  });

  it('reports applied versions that have no local file', () => {
    const plan = planMigrations([file('20260101000000')], [
      { version: '20260101000000', statements: null },
      { version: '20250101000000', statements: null },
    ]);
    expect(plan.missingLocally).toEqual(['20250101000000']);
    expect(plan.changed).toEqual([]);
  });

  it('normalises Windows line endings', () => {
    expect(normaliseSql('a\r\nb')).toBe('a\nb');
  });
});
