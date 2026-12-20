# ADR-0003: Row Level Security model and privilege hardening

**Status:** Accepted (Phase 1)

## Context

Docs 04 and 06 describe RLS as "enabled and forced" on every table. Policies need to know a user's memberships and staff role, which live in RLS-protected tables themselves.

## Decision

1. **RLS is enabled on every table in `public` and `audit`, but not forced.** Membership and staff lookups go through `SECURITY DEFINER` helpers in the `private` schema (`private.my_business_ids`, `private.has_business_role`, `private.is_staff`, `private.staff_role`). They run as the table owner, so forcing RLS on the owner would make them recurse into the policies they serve. The API roles (`anon`, `authenticated`) never own tables and are always subject to RLS, which is the guarantee that matters.
2. **All helpers pin `search_path = ''`** and use schema-qualified names.
3. **Function execution is explicit.** Postgres grants `EXECUTE` on new functions to `PUBLIC`, and a per-schema default cannot revoke that. The migrations revoke the global default for the migration role and revoke `EXECUTE` on every `private` function from `PUBLIC`, then grant each callable function to named roles.
4. **No RLS-bypassing table privileges for API roles.** `TRUNCATE`, `REFERENCES` and `TRIGGER` are revoked from `anon` and `authenticated` on all tables, and sequences are not usable by them.
5. **Column-level grants** limit what customers can update (for example only profile columns of `businesses`; `status`, `slug` and `settings` are server-only).
6. **Commercial tables** (catalogue, prices) are readable only by staff administrators. Visitors and customers read prices only through the reviewed `public.public_price_list` view (owner-privileged by design, exposing only currently effective prices of active products).
7. **Append-only tables** (`audit.audit_events`, `entitlement_events`, `order_line_items`) reject `UPDATE` and `DELETE` with a trigger, which applies even to the service role and the owner.

## Consequences

- `packages/db/tests/schema-coverage.test.ts` fails the build if any table lacks RLS or a policy, if an API role holds a bypassing privilege, if an unreviewed view appears, if a definer function lacks a pinned `search_path`, or if `anon` or `authenticated` can execute a private function outside the reviewed allow-list.
- Docs 04 and 06 were corrected to say "enabled" with a reference to this record.
