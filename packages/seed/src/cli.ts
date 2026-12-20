import { createPostgresDb } from '@eds/db/postgres';
import { runSeed } from './index.ts';

// Usage: DATABASE_URL=postgres://... npm run db:seed
// Add --publish-essential-themes to publish the Essential themes (after their quality gate has passed).
// Refuses to run against production unless --confirm-production is passed.

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. See .env.example.');
  process.exit(1);
}

if (process.env.EDS_ENV === 'production' && !process.argv.includes('--confirm-production')) {
  console.error('EDS_ENV is production. Re-run with --confirm-production for initial setup only.');
  process.exit(1);
}

const db = createPostgresDb({ url, max: 1 });
try {
  const report = await runSeed(db, new Date(), {
    publishEssentialThemes: process.argv.includes('--publish-essential-themes'),
  });
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error('Seed failed:', (error as Error).message);
  process.exitCode = 1;
} finally {
  await db.close();
}
