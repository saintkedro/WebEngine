# ADR-0008: Connecting to Supabase: migration runner, explicit API-role grants, JSON parameters

Status: Accepted

## Context

Connecting the first real Supabase project exposed three things that the PGlite test harness
could not show, because it emulates the platform:

1. Migrations had no runner other than the test harness and the Supabase CLI.
2. Migrations 0100-0700 assumed the older Supabase default that grants the API roles
   (`anon`, `authenticated`, `service_role`) ALL on new public tables, then narrowed it.
   A newer project grants them nothing by default, so every table was unreachable
   (`permission denied for table industries`), even for `service_role`.
3. postgres.js serialises a value a second time for `json`/`jsonb` parameters. The code
   passes `JSON.stringify(value)` (as PGlite expects), so manifests were stored as JSON
   strings and the theme manifest guard rejected them.

## Decision

- `npm run db:migrate` (`packages/db/src/migrate.ts`) applies `supabase/migrations` in
  order, one transaction per file, under an advisory lock. It records versions in
  `supabase_migrations.schema_migrations` (the Supabase CLI's table, so the CLI can be
  adopted later) together with the file text, and refuses to continue if an applied
  migration was edited. `-- --dry-run` lists what is pending. It honours the same
  production guard as the seed (`--confirm-production`).
- Migration `20261220000800_api_role_grants` states the API roles' privileges outright and
  replays the narrowing, instead of editing earlier migrations. `api-grants.test.ts` builds
  the database under both platform defaults (the test shim now has a `restricted` mode) and
  requires identical table and column privileges, no change for projects that already had the
  old default, and the same grants for tables created later. MAINTAIN, which the old
  `ALL` also granted, is deliberately not granted.
- The postgres adapter passes string JSON parameters through unchanged (PGlite's behaviour)
  and serialises anything else.

## Consequences

- A project created with either platform default ends with the same privileges; new
  migrations that add tables get the same default grants and must still add RLS and a policy.
- Functions get no default grant to the API roles; grant EXECUTE explicitly.
- Real-database behaviour is now covered where it can be (grants, serialiser). Anything else
  that differs between PGlite and Supabase is found only by running against a project, so
  smoke-test each new phase against a real project before declaring it done.
- Use the Supabase **session pooler** (port 5432) for migrations and the transaction pooler
  (6543) is fine for the app; the direct connection is IPv6-only on current plans.
