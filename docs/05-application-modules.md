# 05. Application Module Structure

**Status:** Proposal. No code exists yet.

## 1. Recommendation

A **modular monolith in a Turborepo monorepo**: one deployable Next.js application, with business logic in internal packages that have strict, typed boundaries.

| Question | Answer |
|----------|--------|
| Why | One deployment for all tenants and all surfaces keeps operations simple for a small team. Packages enforce separation of concerns (pricing, entitlements, content) without the cost of distributed services. |
| Alternatives | Microservices (premature, high operational cost). Separate repos per surface (duplicated auth and design system). A single flat Next.js app without packages (faster to start, but pricing and entitlement rules drift into UI code, which the brief forbids). |
| Cost | Slightly more initial setup (workspace tooling, package build config). |
| Risks | Package boundaries erode if not enforced. Mitigation: dependency-cruiser or ESLint `import/no-restricted-paths` rules in CI. |

## 2. Repository layout

```
WebEngine/
  apps/
    web/                         Next.js app (all surfaces as route groups)
  packages/
    config/                      Shared tsconfig, eslint, prettier, tailwind preset
    db/                          Generated types, query helpers, migrations runner, RLS test helpers
    domain-pricing/              PricingService, calculator, snapshot builder, quote tokens
    domain-entitlements/         Feature definitions, grant/revoke, require() checks
    domain-orders/               Orders, payment state machine, receipts, refunds
    domain-content/              Pages, sections, catalogue, media, publication snapshots
    domain-themes/               Theme registry, compatibility, switch planning
    domain-production/           Production state machine, QA checks, review tasks
    domain-domains/              Domain records, DNS checks, registrar adapter interface
    domain-identity/             Memberships, staff roles, impersonation, permissions
    domain-support/              Tickets, notifications
    content-model/               Zod schemas for sections, industry blueprints, validators
    integrations/
      paystack/                  Client, webhook signature verification, mappers
      email/                     EmailSender interface, provider adapter, templates
      vercel-domains/            Vercel project domain API client
      registrar/                 Registrar adapter interface, manual workflow adapter
      storage/                   Storage wrapper, upload validation, image processing
    ui/                          EDS design system (tokens, primitives, patterns)
    observability/               Logger, tracing helpers, error reporting wrapper
  themes/
    retail-fashion-*/            One package per theme (renderers, tokens, manifest)
    restaurants-food-*/
    real-estate-*/
    professional-services-*/
    schools-education-*/
    hotels-hospitality-*/
  supabase/
    migrations/
    seed/
    tests/                       pgTAP or SQL-level RLS tests
  docs/                          Planning artefacts (this phase)
  tooling/
    scripts/                     Lint rules, codegen, theme manifest generator
```

## 3. Route groups inside `apps/web`

| Route group | Hostname | Purpose | Auth |
|-------------|----------|---------|------|
| `(marketing)` | everydaydigital.ng | Landing, offers, calculator, theme gallery, legal pages | Public |
| `(auth)` | app.* | Sign up, sign in, password reset, invitation acceptance | Public |
| `(checkout)` | app.* or main | Quote review, payment initiation, return page (shows pending until verified) | Session or guest token |
| `(onboarding)` | app.* | Guided business information, media, theme selection | Business member |
| `(manager)` | app.* | EDS Website Manager | Business member |
| `(admin)` | admin.* | EDS Administration | Staff |
| `(tenant)` | customer domains and previews | Public tenant website renderer | Public, preview token for drafts |
| `api/webhooks/paystack` | app.* | Signed webhook receiver | Signature only |
| `api/jobs/*` | internal | Job runner callbacks | Signed internal token |

Hostname-to-group routing is enforced in `middleware.ts`. The `(admin)` group is reachable only on the admin hostname, and a unit test asserts that admin routes return 404 on every other hostname.

## 4. Package dependency rules

```mermaid
flowchart TB
  web[apps web]
  ui[packages ui]
  pricing[domain-pricing]
  entitlements[domain-entitlements]
  orders[domain-orders]
  content[domain-content]
  themes[domain-themes]
  production[domain-production]
  domains[domain-domains]
  identity[domain-identity]
  support[domain-support]
  model[content-model]
  db[packages db]
  integ[integrations]
  obs[observability]

  web --> ui
  web --> pricing
  web --> entitlements
  web --> orders
  web --> content
  web --> themes
  web --> production
  web --> domains
  web --> identity
  web --> support
  orders --> pricing
  orders --> entitlements
  orders --> integ
  production --> content
  production --> themes
  production --> orders
  content --> model
  content --> entitlements
  themes --> model
  themes --> content
  domains --> integ
  support --> integ
  pricing --> db
  entitlements --> db
  orders --> db
  content --> db
  identity --> db
  pricing --> obs
```

Rules enforced by tooling:

1. `domain-*` packages never import from `apps/web` or `ui`.
2. Only `domain-pricing` may query `price_records`, `discount_rules`, `tax_rules`, `fee_rules`.
3. Only `domain-entitlements` may write `entitlements`. `domain-orders` calls it after verified payment.
4. Themes depend on `content-model` types only and never on database packages, so a theme can be rendered in a test harness without infrastructure.
5. `integrations/*` contain no business rules, only translation to external APIs.
6. A repository-wide check fails the build if a currency literal (`₦`, `NGN`, or numeric amounts adjacent to price words) appears in `apps/` or `packages/` outside tests and seed scripts. This is the technical enforcement of the "no hardcoded prices" rule.

## 5. Module responsibilities and public interfaces

Interfaces below are indicative TypeScript signatures that fix the boundaries. Names may change during implementation.

### `domain-pricing`

```ts
createQuote(input: QuoteRequest, ctx: ActorContext): Promise<Quote>
revalidateQuote(quoteId: string): Promise<QuoteValidation>   // detects stale or expired prices
freezeQuoteIntoOrderSnapshot(quote: Quote): OrderSnapshot
getActivePrice(productId: string, at: Date, currency: string, interval: BillingInterval): Promise<PriceRecord>
```

### `domain-entitlements`

```ts
require(businessId: string, featureKey: string, opts?: { needed?: number }): Promise<void> // throws EntitlementError
getEffective(businessId: string, featureKey: string): Promise<EntitlementValue>
grantFromLineItem(lineItemId: string): Promise<void>
revokeBySource(sourceId: string, reason: string): Promise<void>
```

### `domain-orders`

```ts
createOrderFromQuote(quoteId: string, actor: ActorContext): Promise<Order>
initializePayment(orderId: string): Promise<PaymentInitialization> // amount from DB only
verifyAndSettle(reference: string, via: 'webhook' | 'return' | 'reconcile'): Promise<SettlementResult>
requestRefund(paymentId: string, amountMinor: number, reason: string): Promise<Refund>
```

### `domain-content`

```ts
saveDraftSection(ctx, pageId, sectionId, content): Promise<void>        // validates schema and entitlements
createPublication(websiteId, actor): Promise<Publication>
activatePublication(publicationId, actor): Promise<void>                // atomic pointer switch plus cache invalidation
getPublishedSiteByHostname(hostname): Promise<PublishedSite | null>
```

### `domain-themes`

```ts
listCatalogue(filters): Promise<ThemeSummary[]>
planThemeSwitch(websiteId, targetThemeVersionId): Promise<SwitchPlan>   // compatibility report, no writes
applyThemeSwitch(plan, actor): Promise<void>                            // updates draft only
```

### `domain-production`

```ts
transition(jobId, to: ProductionState, actor): Promise<void>            // enforces legal transitions
runAutomatedChecks(jobId): Promise<QaSummary>
```

### `domain-domains`

```ts
addHostname(websiteId, hostname): Promise<Domain>
checkDns(domainId): Promise<DnsCheck>
RegistrarAdapter { checkAvailability?, register?, renew?, transferOut? } // optional capabilities, never assumed
```

### `integrations/paystack`

```ts
verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean  // HMAC SHA512 with secret key
initializeTransaction(...); verifyTransaction(reference); createRefund(...); createPlan(...);
```

## 6. Cross-cutting conventions

| Concern | Convention |
|---------|-----------|
| Validation | Zod schemas at every boundary (form, Server Action, webhook, job payload). Shared with the UI for client hints, authoritative on the server. |
| Errors | Typed domain errors (`EntitlementError`, `StalePriceError`, `TenantAccessError`) mapped to user-friendly messages. |
| Authorisation | Each Server Action starts with `const ctx = await requireBusinessContext(...)` or `requireStaff(...)`. No data access before this. |
| Database access | Per-request client carrying the user's JWT for RLS. Service-role client is imported only from `*.server.ts` files tagged `server-only`. |
| Logging | Logger adds `request_id`, `business_id`, `actor_id`. PII is never logged in free text. |
| Feature flags | Simple table or environment flags for staged rollouts, never for commercial gating (that is entitlements). |
| Testing | Unit tests for domain packages, SQL tests for RLS, integration tests with a local Supabase, Playwright for end-to-end. |
| i18n | Copy structured for later translation. English only at launch (assumption). |

## 7. Design system (`packages/ui`)

**[Confirmed]** A reusable design system for the EDS administration dashboard, customer dashboard and public marketing site.

- **Tokens:** colour, typography, spacing, radius, motion, defined once, exported as CSS variables so themes and apps can differ while sharing primitives.
- **Primitives:** buttons, inputs, selects, file uploader, dialogs, toasts, tables, tabs, badges, empty states, skeletons.
- **Patterns:** data table with filters, step wizard, approval banner, status timeline, entitlement upsell card, money display component (formats minor units, never accepts raw floats).
- **Accessibility:** keyboard navigation, focus management, contrast checks in CI, minimum 44 px touch targets in the manager shell.
- **Dashboards vs tenant themes:** the EDS design system styles the platform. Tenant themes in `themes/*` are separate design systems with their own tokens, sharing only low-level accessible primitives (for example a lightbox) through a deliberately small shared layer.
- **Documentation:** Storybook (or equivalent) as a living catalogue (proposal; tooling choice open).

## 8. Quality gates in CI (proposed)

1. Type check, lint, unit tests for all packages.
2. Currency-literal scan (rule 6 above).
3. Forbidden imports (service role key in client code, cross-package violations).
4. SQL migration lint and RLS coverage check: every table in `public` has RLS enabled and at least one policy, or an explicit allow-list entry.
5. RLS isolation test suite (see [06-tenant-isolation.md](06-tenant-isolation.md)).
6. Playwright smoke tests on preview deployments.
7. Dependency audit and secret scan (for example gitleaks) on every pull request.
