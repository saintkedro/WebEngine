# ADR-0002: Database tests with PGlite and a Supabase shim

**Status:** Accepted (Phase 1)

## Context

Doc 06 requires tenant isolation tests that run in CI against the real schema and policies. The usual approach (`supabase start` in Docker) was not available in the development environment, and Docker-based tests are slow to start.

## Decision

Database tests run against [PGlite](https://pglite.dev) (Postgres compiled to WebAssembly, in process) with the `citext`, `btree_gist` and `pg_trgm` extensions. Before applying the migrations, `packages/db/src/testing/supabase-shim.ts` recreates the parts of Supabase that the migrations depend on:

- the `anon`, `authenticated` and `service_role` roles (`service_role` bypasses RLS);
- the `auth` schema with `auth.users`, `auth.uid()`, `auth.role()` and `auth.jwt()`;
- Supabase's default grants on the `public` schema.

Tests act as a real API role by running each operation in a transaction with `set_config('role', ...)` and `set_config('request.jwt.claims', ...)`, which is what Supabase's Data API does. Each test file gets a fresh, isolated database.

## Consequences

- All migrations, policies, triggers and functions are exercised on every CI run in seconds, with no Docker.
- The shim can drift from Supabase. Mitigation: before the first production deployment (Phase 2), add a CI job that applies the migrations to a real Supabase instance (`supabase start` or a disposable branch) and runs the same test suites against it.
- PGlite is a dev dependency only; a guard script blocks importing it or the test harness from application code.
