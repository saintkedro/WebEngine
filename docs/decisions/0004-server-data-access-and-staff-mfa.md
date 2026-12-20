# ADR-0004: Server data access with actor context, and staff MFA in the database

**Status:** Accepted (Phase 1)

## Context

Doc 02 places business logic in server-side domain services. Those services must still be constrained by RLS, so a bug in application code cannot leak one tenant's data to another. Decision D-45 requires MFA for all EDS staff.

## Decision

**Actor context.** Server code reaches Postgres directly with postgres.js. Every operation runs inside `withActor(db, actor, fn)` (`packages/db/src/index.ts`), which opens a transaction and sets, transaction-locally, the Postgres role and JWT claims for the actor:

| Actor | Role | Used for |
|-------|------|----------|
| `anonymous` | `anon` | Public pages (for example the price list). |
| `user` | `authenticated`, with `sub` and `aal` from the verified session | Everything a signed-in customer or staff member does. |
| `service` | `service_role` (bypasses RLS) | Trusted jobs after their own checks: seeding, payment settlement and provisioning (later phases). |

Claims come only from `supabase.auth.getClaims()`, which verifies the JWT. Because settings are transaction-local, pooled connections never carry identity between requests. The connection role must be allowed to `SET ROLE` to the three API roles (Supabase's `postgres` role is).

**Staff MFA enforced in the database.** `private.staff_role()` returns a role only when the staff profile is active and, if `mfa_required` (the default), the session's `aal` claim is `aal2`. Every staff policy and function builds on it, so a stolen staff password alone grants nothing. The admin surface sends staff without `aal2` to a TOTP enrolment or verification step (Supabase Auth MFA). Customers are not required to use MFA.

**Application checks** (`@eds/domain-identity`) mirror the database rules to shape the interface and fail early. They never replace RLS. Every server action re-checks authorisation itself, as the Next.js documentation advises, rather than relying on the proxy.

## Consequences

- Tenant isolation and staff restrictions hold even if a page or action forgets a check.
- The service actor is the one bypass. It is confined to server-only modules (a guard script enforces this) and should be reviewed in every pull request that uses it.
- MFA must be enabled for TOTP in the Supabase project (it is by default).
