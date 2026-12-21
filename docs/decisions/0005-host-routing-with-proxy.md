# ADR-0005: Host-based routing with the Next.js proxy

**Status:** Accepted (Phase 1). Surface roles amended by [ADR-0009](0009-product-direction-and-delivery-workflow.md): the offer's sales page moves to the EDS website, so the "marketing" surface becomes the engine's public showcase (theme catalogue, sample previews, public price endpoint, lead intake) on a hostname still to be chosen (D-49), and the app host loses public sign-up. The routing mechanism below is unchanged; renaming `EDS_MARKETING_HOST` and `site-marketing` is an implementation detail for Phase 3.

## Context

Doc 02 defines four surfaces on different hostnames: the EDS marketing site, the customer Website Manager (`app.`), EDS Admin (`admin.`), and tenant websites on custom domains or platform subdomains. Admin routes must never be reachable on any other host.

## Decision

One Next.js app serves all four. `apps/web/src/proxy.ts` classifies the request's `Host` header (`EDS_MARKETING_HOST`, `EDS_APP_HOST`, `EDS_ADMIN_HOST`; anything else is a tenant) and **rewrites every path** into an internal segment: `site-marketing`, `site-app`, `site-admin` or `site-tenant/[hostname]`. Because the prefix is always added, typing `/site-admin/...` on another host resolves to a non-existent route (404). Malformed `Host` headers get a 400.

The proxy also:

- refreshes Supabase sessions on the app and admin hosts only (tenant and marketing responses never set auth cookies);
- redirects signed-out visitors on the admin host to sign-in (the first gate only; pages and actions check again);
- sets an `x-request-id` for log correlation and an `x-eds-surface` header that server actions use to refuse running on the wrong surface.

Sessions are per host: signing in to the Website Manager does not sign you in to EDS Admin.

## Consequences

- Locally: `localhost:3000` (marketing), `app.localhost:3000`, `admin.localhost:3000`. Any other name that resolves to the machine acts as a tenant host.
- Tenant site rendering returns 404 until the theme engine lands (Phase 3); no placeholder content is served on customer domains.
