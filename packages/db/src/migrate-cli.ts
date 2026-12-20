import { runMigrations } from './migrate.ts';

// Usage: npm run db:migrate [-- --dry-run]
// Reads DATABASE_URL (apps/web/.env.local is loaded by the npm script).
// Refuses to run against production unless --confirm-production is passed.

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. See .env.example.');
  process.exit(1);
}

if (process.env.EDS_ENV === 'production' && !process.argv.includes('--confirm-production')) {
  console.error('EDS_ENV is production. Re-run with --confirm-production to apply migrations.');
  process.exit(1);
}

try {
  const dryRun = process.argv.includes('--dry-run');
  const result = await runMigrations({ url, dryRun, log: (m) => console.log(m) });
  console.log(
    JSON.stringify(
      {
        dryRun,
        applied: result.applied,
        alreadyApplied: result.alreadyApplied.length,
        pending: dryRun ? result.pending : [],
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
