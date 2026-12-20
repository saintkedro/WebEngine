# Contributing

## Requirements

- Node.js 22.18 or later (`.nvmrc`), npm 10.
- No Docker is needed for tests: database tests run on PGlite (see [ADR-0002](docs/decisions/0002-database-tests-with-pglite.md)).

## Getting started

```bash
npm ci
npm run verify   # price scan, import guard, typecheck, lint, all tests
npm run dev      # http://localhost:3000
```

The app is routed by hostname ([ADR-0005](docs/decisions/0005-host-routing-with-proxy.md)):

| URL | Surface |
|-----|---------|
| `http://localhost:3000` | Marketing site (`/design-system` shows the design system) |
| `http://app.localhost:3000` | Website Manager (customers) |
| `http://admin.localhost:3000` | EDS Admin (staff) |

Most browsers resolve `*.localhost` to your machine automatically.

## Connecting Supabase

Without configuration the app runs, but sign-in and live prices show as unavailable; nothing is simulated. To connect a project (EDS-owned, decision D-04):

1. Copy `.env.example` to `apps/web/.env.local` and fill in the Supabase URL, publishable key and `DATABASE_URL`. Never commit this file.
2. Apply the migrations: `npm run db:migrate` (add `-- --dry-run` to list what is pending). It applies `supabase/migrations` in order, one transaction per file, and refuses to run if an already applied migration was edited. Use a **pooler** connection string for `DATABASE_URL` (Connect > Session pooler, port 5432); the direct `db.<ref>.supabase.co` host is IPv6-only. Percent-encode special characters in the password (`@` is `%40`).
3. In Supabase Auth settings, add `http://app.localhost:3000/auth/callback` (and the production equivalent) to the redirect URLs, and keep TOTP MFA enabled.
4. Seed reference data and the initial catalogue: `npm run db:seed`. It is idempotent and never overwrites changes made in EDS Admin.
5. Create staff: sign up a user, then as a database administrator insert a row into `public.staff_profiles` (role `support`, `operator`, `admin` or `super_admin`). Staff must set up an authenticator app at first admin sign-in.

## Themes

A theme is a package in 	hemes/ that supplies a manifest and CSS; the shared renderers live in packages/theme-kit. Run the gate with pm test --workspace @eds/theme-quality. Draft previews need EDS_PREVIEW_HOST and EDS_PREVIEW_SECRET (at least 32 characters; see .env.example). Without them previews are unavailable; nothing is simulated.

## Rules that CI enforces

- **No hardcoded prices.** Prices come from the pricing engine (`listPublicPrices`, `resolvePrice`) and are displayed with `formatMoney`. Amounts in tests and in `packages/seed/src/data.ts` are allowed. `npm run check:prices` fails otherwise.
- **Privileged code stays on the server.** Client components may not import the database adapter, `*.server` modules, `next/headers` or `server-only`. The PGlite test harness may not be imported by application code. `npm run check:imports` fails otherwise.
- **Every table has RLS and a policy.** `packages/db/tests/schema-coverage.test.ts` fails when a new table, view or function is not covered. Add the policy, or add a reviewed allow-list entry with a reason.
- **No secrets in the repository.** CI runs gitleaks. Secrets go in environment variables, never with a `NEXT_PUBLIC_` prefix.

## Writing data access code

- Run every query inside `withActor` (in the web app: `runAs`) with the real caller: `{ kind: 'user', userId, aal }` from the verified session, or `{ kind: 'anonymous' }`. RLS then applies.
- Use `{ kind: 'service' }` only for trusted jobs after explicit checks. It bypasses RLS; call it out in your pull request.
- Server actions must check authorisation themselves (`requireUser`, `requireStaff`); the proxy is only a first gate.
- Money is integer minor units plus a currency code (`Money`). Never use floating-point amounts.

## Database changes

- Add a new migration file `supabase/migrations/<yyyymmddhhmmss>_<name>.sql`; never edit a migration that has been applied to a shared environment.
- Pin `search_path = ''` on `security definer` functions, schema-qualify every name, and grant `EXECUTE` explicitly.
- Add isolation tests for every new tenant table in `packages/db/tests`.

## Decisions

Record significant decisions, and any deviation from the approved documents, as a new file in [docs/decisions](docs/decisions/README.md).
