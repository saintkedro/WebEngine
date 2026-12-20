# 06. Tenant Isolation Strategy

**Status:** Proposal. **[Confirmed]** requirement: strict database-level and application-level tenant isolation, Row Level Security where applicable, and tests for cross-tenant leakage.

## 1. Model

**[Proposal]** Shared database, shared schema, tenant key (`business_id`) on every tenant-owned row, enforced by Postgres Row Level Security and repeated in application authorisation.

| Question | Answer |
|----------|--------|
| Why this model? | Thousands of tenants with small data volumes do not justify a database or schema each. Per-tenant databases multiply cost, migrations and connection pools by 20,000. Shared schema with RLS is the standard pattern for this scale. |
| Alternatives | Schema per tenant (migration time and catalogue bloat grow with tenant count, hard to query globally). Database per tenant (cost and operations prohibitive, and the brief says to avoid this unless justified). Application-only filtering without RLS (one missed `where` clause leaks data, rejected by the brief). |
| Cost | Policy design and test effort up front, small query overhead from policy predicates (mitigated by indexing on `business_id`). |
| Risks | A policy mistake is a data breach. Misuse of the service role key bypasses everything. Mitigation: layered defences below and mandatory automated isolation tests. |

## 2. Defence in depth

| Layer | Control | Failure it protects against |
|-------|---------|-----------------------------|
| 1. Identity | Supabase Auth sessions. Business membership table. Staff profiles for EDS. | Unauthenticated access, privilege confusion between customers and staff. |
| 2. Application authorisation | Every Server Action and route handler first resolves a `BusinessContext` (user, business id, role) from the session and membership table. The business id is **never** taken from client input, URL, or body without checking membership. | Insecure direct object references. |
| 3. Database RLS | Policies on every tenant table (see [04-database-schema.md](04-database-schema.md) section 10). `with check` clauses stop writing rows into other tenants. | Application bugs that skip filters. |
| 4. Composite integrity | Foreign keys include `business_id` (for example `(website_id, business_id)`) so child rows cannot reference another tenant's parent. | Cross-tenant references created by an authorised but buggy write path. |
| 5. Storage policies | Object paths start with `business/{business_id}/`. Policies check the path prefix against membership. | File access across tenants. |
| 6. Cache | Cache keys and tags include the website id. Authenticated responses are never cacheable at the CDN (`Cache-Control: private, no-store`). | Serving one tenant's cached response to another. |
| 7. Public renderer | Reads only the published snapshot through a narrow function that returns data for exactly one hostname. | Draft or private data exposed on public routes. |
| 8. Service role containment | Service role client only in server-only modules. Lint rule and CI scan reject imports elsewhere. Rotated keys, restricted to server environment. | RLS bypass by accident. |
| 9. Observability | Every request logs `business_id`. Anomaly alerts for requests where the session's business differs from the data's business (should be zero). | Silent leakage. |
| 10. Audit | Staff access to a customer is through impersonation sessions with reason and expiry, logged. | Insider misuse. |

## 3. Resolving the tenant

| Surface | How tenant is determined |
|---------|--------------------------|
| Website Manager | From the session's membership. If a user has several businesses, the active business id is stored in a signed, HTTP-only cookie **and revalidated against memberships on every request**. |
| EDS Administration | Staff are not bound to one tenant. Every admin query takes an explicit business id and is authorised by staff role. Customer data views are read-only for support. |
| Tenant public site | From the request hostname via `domains` table (unique hostname). No client-supplied identifiers. |
| Public enquiry form | Website id is bound to the hostname server-side, never trusted from the form body. |
| Webhooks | Payment reference maps to an order, which maps to a business. Business id in webhook metadata is cross-checked, not trusted. |
| Background jobs | Job payload contains ids, but the job loads the record and derives the tenant from the record itself, then logs it. |

## 4. Special cases

- **Users in multiple businesses:** allowed. Policies use set membership (`business_id in (...)`), not a single claim, and the application chooses the active business explicitly.
- **Staff accounts that are also customers:** the two identities are separate rows. A staff user has no implicit customer access unless an impersonation session exists.
- **Shared global data:** industries, feature definitions, themes and active catalogue prices are global read data. They contain no tenant data.
- **Aggregated analytics:** platform-wide reports run with staff authority and aggregate only. Customer-facing analytics query by business id with RLS.
- **Exports and deletion:** run through jobs that take a business id from a verified owner request.
- **Soft-deleted rows:** excluded by policies or views for customer roles.

## 5. Automated isolation tests

**[Confirmed]** Test for cross-tenant data leakage.

### 5.1 Test fixtures

Seed two businesses (A and B), each with: an owner, an editor, a viewer; a website; pages and sections; catalogue items; media; enquiries; an order, payment and entitlements; a domain; a support ticket. Plus a staff support user, a staff admin user, and an anonymous client.

### 5.2 Generic test driven by the catalogue of tables

A test iterates **every table** in `public` (using the system catalogue) and fails if a table is not listed in an allow-list of either:

- tenant tables (must have `business_id`, RLS enabled, at least one policy; see [ADR-0003](decisions/0003-row-level-security-model.md) on why RLS is enabled rather than forced), or
- global tables (explicitly reviewed as non-tenant, for example `industries`).

This makes forgetting RLS on a new table a failing build, not a review comment.

### 5.3 Behavioural matrix

For each tenant table T and each actor, assert the expected outcome:

| Actor | SELECT rows of A | SELECT rows of B | INSERT into A | INSERT into B | UPDATE A row | UPDATE B row | DELETE B row | Move row from A to B |
|-------|------------------|------------------|---------------|---------------|--------------|--------------|--------------|----------------------|
| Owner of A | allowed | 0 rows | allowed (if policy allows) | denied | allowed | 0 rows affected | 0 rows affected | denied by `with check` |
| Editor of A | allowed | 0 rows | content tables only | denied | content tables only | 0 rows | 0 rows | denied |
| Viewer of A | allowed | 0 rows | denied | denied | denied | 0 rows | 0 rows | denied |
| Owner of B | 0 rows | allowed | denied | allowed | 0 rows | allowed | allowed | denied |
| Anonymous | 0 rows (no direct table access) | 0 rows | denied | denied | denied | denied | denied | denied |
| Staff support | read | read | denied | denied | denied | denied | denied | denied |
| Staff admin | read | read | allowed on admin-owned tables | same | same | same | same | n/a |

### 5.4 Additional leakage scenarios

1. **Foreign key smuggling:** as owner of A, insert a `page_sections` row with `page_id` from B. Must fail via composite key or policy.
2. **JWT tampering:** a token with a forged `business_id` claim must grant nothing because policies join the membership table and do not rely on custom claims.
3. **Function leakage:** every `security definer` function is tested with a user of the wrong tenant. The `search_path` is pinned.
4. **Views:** views are created `with (security_invoker = true)` so RLS of the caller applies. A test enumerates all views.
5. **Storage:** user A attempts to read, list and overwrite a path under B's prefix. All denied.
6. **Public renderer:** request with Host of B returns only B's published data. Host of an unpublished site returns the holding page. Unknown host returns generic 404. A draft slug returns 404 on the public route.
7. **Cache poisoning:** two sequential requests with different hosts and the same path never share a cache entry (assert on cache tags and response bodies).
8. **IDOR at the API layer:** Playwright or integration tests call each Server Action and route with another tenant's identifiers while signed in as A, expecting a not found or forbidden response and identical timing class (no existence oracle).
9. **Webhook spoofing:** unsigned or wrongly signed webhooks are rejected and recorded with `signature_valid = false`.
10. **Impersonation:** an expired impersonation session grants nothing. An edit-scope session writes audit events.
11. **Entitlement bypass:** direct API calls attempting to exceed `max_pages` or use an unpurchased feature are rejected even if the UI hides the control.
12. **Mass assignment:** payloads containing `business_id`, `status`, `amount_minor` or `price_record_id` in customer-controlled calls are ignored or rejected.

### 5.5 When tests run

| Trigger | Suites |
|---------|--------|
| Every pull request | Schema coverage test, RLS matrix on a local Supabase, API IDOR tests. |
| Before each release | Full leakage scenarios, public renderer host tests. |
| Phase 9 | Independent penetration test focused on tenant isolation (budget required, see risk register). |
| Quarterly after launch | Re-run plus review of new tables and functions. |

## 6. Operational safeguards

- Service role and database credentials only in the secret store of the hosting platform, rotated on staff change or suspected exposure.
- Production database access for humans is limited, logged, and read-only by default.
- Row counts per tenant monitored. A sudden spike in rows returned for a single request triggers an alert.
- Customer-facing error messages never reveal whether another tenant's identifier exists.
- Data export and delete requests require owner verification and are logged.

## 7. Known residual risks

1. A mistaken `security definer` function can bypass RLS. Mitigation: code review checklist, tests above, and a list of all definer functions maintained in the repository.
2. A shared database means a noisy tenant (for example a bot filling the enquiry form) can affect others. Mitigation: rate limits, per-tenant quotas, connection pooling.
3. Misconfigured caching at the CDN level can leak authenticated content. Mitigation: explicit private cache headers on all authenticated routes and cache tests.
