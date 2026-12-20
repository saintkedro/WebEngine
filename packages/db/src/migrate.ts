import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

/**
 * Applies the SQL files in supabase/migrations to a real Postgres database, in filename
 * order, each in its own transaction. Server-side tooling only.
 *
 * Applied migrations are recorded in supabase_migrations.schema_migrations, the table the
 * Supabase CLI uses, so `supabase db push` keeps working if the team adopts it later.
 * The full file text is stored; a migration that was edited after being applied is
 * refused, because migrations are append-only once they have run anywhere shared
 * (CONTRIBUTING.md).
 */

export const DEFAULT_MIGRATIONS_DIR = fileURLToPath(new URL('../../../supabase/migrations/', import.meta.url));

/** Arbitrary constant: serialises concurrent runs against the same database. */
const MIGRATION_LOCK_KEY = 7_283_461_950;

export interface MigrationFile {
  version: string;
  name: string;
  file: string;
  sql: string;
}

export interface AppliedMigration {
  version: string;
  statements: string[] | null;
}

export interface MigrationPlan {
  pending: MigrationFile[];
  alreadyApplied: string[];
  /** Applied versions whose file text no longer matches what was run. */
  changed: string[];
  /** Applied versions with no local file. */
  missingLocally: string[];
}

const FILE_PATTERN = /^(\d{14})_([a-z0-9_]+)\.sql$/;

/** Line endings differ between Windows and CI checkouts; they must not count as edits. */
export const normaliseSql = (sql: string): string => sql.replace(/\r\n/g, '\n');

export async function readMigrationFiles(dir: string = DEFAULT_MIGRATIONS_DIR): Promise<MigrationFile[]> {
  const names = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  const files: MigrationFile[] = [];
  for (const file of names) {
    const match = FILE_PATTERN.exec(file);
    if (!match) throw new Error(`Migration file name must be <yyyymmddhhmmss>_<name>.sql: ${file}`);
    files.push({
      version: match[1]!,
      name: match[2]!,
      file,
      sql: normaliseSql(await readFile(join(dir, file), 'utf8')),
    });
  }
  const seen = new Set<string>();
  for (const f of files) {
    if (seen.has(f.version)) throw new Error(`Two migrations share the version ${f.version}`);
    seen.add(f.version);
  }
  return files;
}

export function planMigrations(files: MigrationFile[], applied: AppliedMigration[]): MigrationPlan {
  const appliedByVersion = new Map(applied.map((a) => [a.version, a]));
  const plan: MigrationPlan = { pending: [], alreadyApplied: [], changed: [], missingLocally: [] };
  for (const file of files) {
    const record = appliedByVersion.get(file.version);
    if (!record) {
      plan.pending.push(file);
      continue;
    }
    plan.alreadyApplied.push(file.version);
    const recorded = record.statements?.map(normaliseSql).join('\n') ?? null;
    if (recorded !== null && recorded !== file.sql) plan.changed.push(file.version);
  }
  const local = new Set(files.map((f) => f.version));
  plan.missingLocally = applied.map((a) => a.version).filter((v) => !local.has(v));
  return plan;
}

export interface RunOptions {
  url: string;
  dir?: string;
  dryRun?: boolean;
  log?: (message: string) => void;
}

export interface RunResult {
  applied: string[];
  alreadyApplied: string[];
  pending: string[];
}

export async function runMigrations(options: RunOptions): Promise<RunResult> {
  const log = options.log ?? (() => {});
  const files = await readMigrationFiles(options.dir);
  const sql = postgres(options.url, { max: 1, prepare: false, connect_timeout: 20,
    idle_timeout: 10,
    onnotice: () => {}, // "already exists, skipping" notices are expected and not useful
  });

  try {
    await sql.unsafe(`
      create schema if not exists supabase_migrations;
      create table if not exists supabase_migrations.schema_migrations (
        version text not null primary key,
        statements text[],
        name text
      );
    `);

    const applied = (await sql.unsafe(
      'select version, statements from supabase_migrations.schema_migrations order by version',
    )) as unknown as AppliedMigration[];

    const plan = planMigrations(files, applied);
    if (plan.changed.length > 0) {
      throw new Error(
        `Applied migrations were edited after they ran: ${plan.changed.join(', ')}. ` +
          'Never edit an applied migration; add a new one.',
      );
    }
    for (const version of plan.missingLocally) {
      log(`warning: ${version} is recorded as applied but has no local file`);
    }

    const result: RunResult = {
      applied: [],
      alreadyApplied: plan.alreadyApplied,
      pending: plan.pending.map((m) => m.file),
    };
    if (options.dryRun || plan.pending.length === 0) return result;

    for (const migration of plan.pending) {
      log(`applying ${migration.file}`);
      try {
        await sql.begin(async (tx) => {
          await tx.unsafe(`select pg_advisory_xact_lock(${MIGRATION_LOCK_KEY})`);
          const [existing] = await tx.unsafe(
            'select 1 as present from supabase_migrations.schema_migrations where version = $1',
            [migration.version],
          );
          if (existing) return; // another run applied it while this one waited for the lock
          await tx.unsafe(migration.sql);
          await tx.unsafe(
            'insert into supabase_migrations.schema_migrations (version, statements, name) values ($1, $2, $3)',
            [migration.version, [migration.sql], migration.name],
          );
        });
      } catch (error) {
        throw new Error(`Migration ${migration.file} failed and was rolled back: ${(error as Error).message}`, {
          cause: error,
        });
      }
      result.applied.push(migration.file);
    }
    return result;
  } finally {
    await sql.end({ timeout: 5 });
  }
}
