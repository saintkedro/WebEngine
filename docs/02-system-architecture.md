# 02. System Architecture Document

**Status:** Approved planning baseline, amended by [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md) (21 December 2026): no public sign-up or checkout surface, sales on the EDS website, projects and workflow templates in place of production jobs, static bundle export. Tags used: **[Confirmed]**, **[Assumption]**, **[Proposal]** (see [01-product-requirements.md](01-product-requirements.md)).

## 1. Architecture goals

1. Serve up to 20,000 independent business websites from a shared platform, not 20,000 hosting environments.
2. Keep every commercial price in one service (central pricing engine).
3. Separate content from presentation so themes can change safely.
4. Make tenant isolation a property of the database, not just of application code.
5. Verify every payment and enforce every entitlement on the server.
6. Keep operating cost per tenant low and predictable (see [17-infrastructure-cost-model.md](17-infrastructure-cost-model.md)).

## 2. Stack recommendation

**[Proposal]** Next.js (App Router) and TypeScript in a Turborepo monorepo, PostgreSQL via Supabase (Auth, Storage, Row Level Security), deployed to Vercel in a single multi-tenant project, Paystack for payments, a transactional email provider (Resend is the working candidate), and a queue for background jobs.

The brief asks us not to adopt the candidate stack blindly. Each element is evaluated below. Supplier prices were read from official pages on 20 December 2026 and must be re-verified before procurement.

### 2.1 Application framework: Next.js with TypeScript

| Question | Answer |
|----------|--------|
| What do we recommend? | Next.js App Router, TypeScript strict mode, React Server Components, a single app that contains marketing, authentication, onboarding, Website Manager, EDS Administration and the tenant site renderer as route groups. *ADR-0009: "marketing" becomes the public theme showcase plus the price and lead endpoints the EDS website uses; "authentication" is sign-in and invitation acceptance (no public sign-up).* |
| Why is it appropriate? | One codebase and one deployment can serve every tenant site by resolving the request hostname in middleware. Server Components and Server Actions keep business logic on the server. ISR and CDN caching suit mostly-static small-business sites. Type sharing between UI, services and database types reduces defects. |
| Alternatives considered | Remix or React Router (good server model but a smaller ecosystem for ISR and image tooling). Astro (excellent for static sites, weaker for the authenticated dashboards that make up half of this product). A static site generator that builds one site per tenant (build times and deploy fan-out become the bottleneck at thousands of tenants). Separate frontends for admin, manager and tenant sites (more deployments, duplicated auth and design system). |
| Cost or requirement | No licence cost. Requires engineers experienced with the App Router caching model. |
| Risks | Caching semantics change between Next.js major versions. Coupling to Vercel features (middleware, ISR). Mitigation: keep business logic in framework-independent packages (`packages/pricing`, `packages/entitlements`) so a move to another host is possible. |

### 2.2 Data platform: Supabase (PostgreSQL, Auth, Storage)

| Question | Answer |
|----------|--------|
| What do we recommend? | One production Supabase project (plus staging) with PostgreSQL, Row Level Security, Supabase Auth and Supabase Storage. |
| Why is it appropriate? | PostgreSQL is a strong fit for relational commercial data (orders, prices, entitlements) and also stores JSON content. Row Level Security gives database-level tenant isolation, which the brief requires. Auth and Storage reduce build effort. |
| Alternatives considered | Neon or RDS Postgres with a separate auth provider such as Clerk or Auth.js (more flexibility, more integration work, no native storage policies tied to the same RLS model). Firebase (document model is a poorer fit for pricing, orders and reporting). PlanetScale or MySQL (no Postgres RLS). Self-managed Postgres on a VPS (lowest cash cost, highest operational burden and risk for a small team). |
| Cost or requirement | Verified list prices: Pro plan from $25 per month including 8 GB disk, 100 GB file storage and 100,000 monthly active users; additional disk at $0.125 per GB; storage beyond 100 GB at $0.0213 per GB; uncached egress beyond 250 GB at $0.09 per GB; cached egress beyond 250 GB at $0.03 per GB. Compute is billed separately: Micro about $10 (covered by the $10 monthly credit on paid plans), Small about $15, Medium about $60, Large about $110, XL about $210, 2XL about $410 per month. Source: [supabase.com/pricing](https://supabase.com/pricing) and [Compute and Disk](https://supabase.com/docs/guides/platform/compute-and-disk). |
| Risks | RLS mistakes can leak data, so isolation tests are mandatory (see [06-tenant-isolation.md](06-tenant-isolation.md)). One shared database is a single point of failure and a scaling ceiling; mitigation is compute upgrades, read replicas, archival, and an export path to plain Postgres. Point-in-time recovery pricing was not verified for this report and must be checked. Region latency for Nigerian users must be measured (open decision). |

### 2.3 Hosting and delivery: Vercel, single multi-tenant project

| Question | Answer |
|----------|--------|
| What do we recommend? | One Vercel project serving all tenants. Each custom domain is added to the project with the Vercel project domain API, then verified after the customer sets DNS. |
| Why is it appropriate? | Vercel documents this pattern as "Multi-Tenant: single codebase serving multiple tenants with their own domains" and states the Pro plan has unlimited domains with a soft limit of 100,000 ([multi-tenant reference](https://vercel.com/docs/platforms/multi-tenant-platforms/reference)). Domains incur no additional cost within plan limits. Automatic SSL is handled by the platform. |
| Alternatives considered | One Vercel project per customer (rejected: 20,000 projects, deploy fan-out, cost). Self-hosted Next.js on VPS or Kubernetes with Caddy or Traefik for on-demand TLS (lower unit cost at scale, but EDS would own TLS, scaling, patching and on-call). Cloudflare Pages/Workers with Cloudflare for SaaS custom hostnames (strong candidate for cost at high egress, kept as the main migration option). Netlify (comparable, fewer verified details gathered). |
| Cost or requirement | Pro seat $20 per month with $20 monthly usage credit. Fast Data Transfer on demand $0.15 per GB, CDN requests on demand $2.00 per million, Fast Origin Transfer $0.06 per GB. New Pro teams default to Flat Rate CDN with a fixed capacity tier; tier prices were not retrievable during this research and must be obtained from Vercel. Source: [Vercel pricing](https://vercel.com/docs/pricing). |
| Risks | Egress is the largest cost driver at 20,000 sites (quantified in doc 17). Vendor concentration. Mitigation: aggressive caching, image optimisation, early negotiation (Flat Rate CDN or Enterprise), and a documented Cloudflare migration path. |

### 2.4 Payments: Paystack

| Question | Answer |
|----------|--------|
| What do we recommend? | Paystack as initial gateway, server-side initialisation and verification, signed webhook handling, idempotent processing. See [15-payments.md](15-payments.md). |
| Why is it appropriate? | Built for Nigeria. Documented transaction verification, webhooks, plans and subscriptions (card and direct debit). |
| Alternatives considered | Flutterwave (comparable coverage, evaluate as secondary gateway behind an adapter). Bank transfer with manual reconciliation (poor at volume). Stripe (not primarily available for Nigerian merchants; not assumed). |
| Cost or requirement | Published local fee: 1.5 percent plus ₦100, ₦100 waived under ₦2,500, capped at ₦2,000 per transaction. International cards 3.9 percent plus ₦100. Direct debit 0.5 percent capped at ₦1,000. Source: [paystack.com/pricing](https://paystack.com/pricing) and [support article](https://support.paystack.com/en/articles/2130306). EDS needs a verified Paystack business account. |
| Risks | Per Paystack documentation failed subscription charges are not retried, so EDS must run its own reminder and retry process. Subscriptions support card and direct debit only. Gateway outages require pending states and reconciliation jobs. |

### 2.5 Transactional email

| Question | Answer |
|----------|--------|
| What do we recommend? | A provider behind an `EmailSender` interface. **[Confirmed, ADR-0009]** Resend is the provider (D-30). Until the EDS-owned account and verified sending domain exist, messages go to a visible outbox marked "not sent". |
| Why? | Simple API, adequate deliverability controls, predictable pricing. |
| Alternatives | Postmark (strong deliverability reputation), SendGrid, Amazon SES (lowest unit cost, more setup). |
| Cost | Resend published plans: Free 3,000 emails per month (100 per day); Pro $20 per month for 50,000 or $35 for 100,000; Scale $90 for 100,000 up to $1,150 for 2,500,000; overage $0.90 per 1,000 on Pro. Source: [resend.com/pricing](https://resend.com/pricing). |
| Risks | Shared-IP reputation, enquiry notification volume, Nigerian mailbox providers filtering. Use SPF, DKIM, DMARC on the EDS sending domain and never send as the customer's domain without verification. |

### 2.6 Image storage and delivery

**[Proposal]** Phase it. Pilot: upload to Supabase Storage in tenant-prefixed paths, process on upload (resize, strip metadata, convert to modern formats), serve through the Next.js image pipeline and the CDN. Revisit at 1,000 tenants: compare Supabase image transformations (pricing includes 100 images transformed then $5 per 1,000 on Pro), Vercel image optimisation charges, and a dedicated image CDN such as Cloudinary or Cloudflare Images. Pre-generating a fixed set of sizes at upload is preferred over on-demand transformation because it makes cost predictable.

**[Confirmed, ADR-0009]** Until a malware scanning tool is chosen (D-37), an EDS staff member approves each uploaded image before it can appear in a publication or an export. Uploads are limited to JPEG, PNG and WebP, size-limited, content-checked, and originals stay private.

### 2.7 Background jobs

**[Proposal]** Use a durable job runner, not request handlers, for post-payment provisioning, image processing, publication, domain polling, reminders and webhook retries. Candidates: Inngest, Trigger.dev, or a Postgres-backed queue (pg-boss or Supabase Queues). Selection is an open decision. The interface is a small `JobQueue` abstraction so the choice is reversible.

### 2.8 Observability

**[Proposal]** Structured JSON logs carrying `business_id`, `request_id` and `actor_id`. Error tracking (Sentry or equivalent). Uptime checks on sampled tenant sites and critical endpoints. Job dashboards. Product analytics must be privacy-conscious (open decision).

---

## 3. Logical architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    EDSWebsite[EDS website, offer page, external]
    Showcase[Public theme showcase]
    WManager[Website Manager and project portal]
    EDSAdmin[EDS Administration]
    TenantSite[Customer public websites]
  end

  subgraph vercel [Vercel]
    MW[Host based middleware]
    AppRouter[Next.js App Router]
    API[Route handlers and Server Actions]
  end

  subgraph domain [Domain services in packages]
    Pricing[PricingService]
    Entitle[EntitlementService]
    Publish[PublicationService]
    Domains[DomainService]
    Orders[OrderService]
    Production[WorkflowService]
  end

  subgraph jobs [Background jobs]
    Queue[Job queue]
    Workers[Workers]
  end

  subgraph supabase [Supabase]
    PG[(PostgreSQL with RLS)]
    Auth[Auth]
    Storage[Storage]
  end

  subgraph external [External services]
    Paystack[Paystack]
    Email[Transactional email]
    Registrar[Registrar or manual workflow]
    VercelAPI[Vercel domain API]
    Monitor[Error tracking and uptime]
  end

  EDSWebsite -- price endpoint and lead intake --> AppRouter
  Showcase --> AppRouter
  WManager --> AppRouter
  EDSAdmin --> AppRouter
  TenantSite --> MW --> AppRouter
  AppRouter --> API
  API --> Pricing
  API --> Entitle
  API --> Publish
  API --> Orders
  API --> Production
  Pricing --> PG
  Entitle --> PG
  Publish --> PG
  Orders --> PG
  API --> Auth
  API --> Storage
  Orders --> Paystack
  Queue --> Workers
  Workers --> Email
  Workers --> Domains
  Domains --> Registrar
  Domains --> VercelAPI
  Workers --> PG
  API --> Monitor
```

**[Confirmed, ADR-0009]** The offer's sales page is on the EDS website, outside this application. The engine exposes a public, cached, read-only price endpoint for the advertised offer only (price, renewal and recurring prices, availability and read time; never more than `public_price_list` exposes; selection mechanism D-58) and a lead intake endpoint. The EDS website is static HTML, CSS and JavaScript and calls both from the browser, so the engine allows cross-origin requests from its origins only; that check is not authentication, so lead intake is also rate-limited, uses a honeypot and validates on the server (D-54). If a call fails the site shows "Contact us", never a typed price. There is no public sign-up, public calculator or browser checkout surface. Production work is organised as projects running versioned workflow templates (WorkflowService, section 5).

## 4. Request routing and surfaces

| Hostname | Purpose | Notes |
|----------|---------|-------|
| `everydaydigital.ng` | ~~Marketing, pricing calculator, theme gallery, checkout entry~~ The **EDS website**, including the offer's sales page and quote request form. Not served by this application (ADR-0009). | Reads prices from the engine's price endpoint; posts quote requests to lead intake. |
| Engine public host (name open, D-49) | Public theme showcase and sample previews, public price endpoint, lead intake | Public and heavily cached (lead intake is not cached; rate-limited and origin-checked). |
| `app.everydaydigital.ng` | Sign-in, invitation acceptance, onboarding, EDS Website Manager and project portal | Session required. No public sign-up (ADR-0009). |
| `admin.everydaydigital.ng` | EDS Administration | Staff only, stricter session lifetime, optional IP allow-listing or MFA requirement (proposal). |
| `preview.everydaydigital.ng/{token}` or a wildcard such as `*.preview.everydaydigital.ng` | Draft and staging previews | Signed, expiring, no indexing (`noindex`). Wildcard needs a Vercel wildcard domain configuration to verify. |
| Customer domains (apex and `www`) | Published tenant websites | Resolved by `domains` table lookup. |

**[Confirmed]** Customer production sites use custom domains first. Platform subdomains are for preview and staging.

### Tenant site request lifecycle

```mermaid
sequenceDiagram
  participant V as Visitor
  participant CDN as Vercel CDN
  participant MW as Middleware
  participant R as Tenant renderer
  participant DB as Postgres

  V->>CDN: GET https://customerdomain.ng/about
  alt cache hit
    CDN-->>V: Cached HTML
  else cache miss
    CDN->>MW: Request with Host header
    MW->>DB: Lookup host to website id (cached)
    alt unknown or unpublished host
      MW-->>V: Branded not found or holding page
    else known host
      MW->>R: Rewrite to tenant route with website id
      R->>DB: Load published snapshot and theme version
      R-->>CDN: HTML with cache tags for website id
      CDN-->>V: HTML
    end
  end
```

Key points:

- The renderer reads only the **published snapshot**, never draft tables.
- Cache tags include the website identifier so a publish event invalidates exactly one tenant.
- Unknown hosts return a branded holding page and never expose another tenant.

## 5. Service boundaries

These are modules in a modular monolith, not separate deployments. Each has a typed interface in a package and owns its tables.

| Service | Responsibility | Owns tables (see doc 04) |
|---------|----------------|--------------------------|
| PricingService | Catalogue lookup, price resolution by date, discounts, taxes and fees, quotation creation, snapshot building | `commercial_products`, `price_records`, `price_schedules`, `discount_rules`, `tax_rules`, `quotes`, `quote_items` |
| EntitlementService | Feature keys, limits, grants from orders, revocation, checks | `feature_definitions`, `entitlements`, `entitlement_events` |
| OrderService | Orders, line item snapshots, payment state machine, receipts, refunds | `orders`, `order_line_items`, `payments`, `payment_events`, `refunds`, `invoices` |
| ThemeService | Catalogue, versions, compatibility, switch plans | `themes`, `theme_versions`, `theme_compatibility`, `theme_purchases` |
| ContentService | Pages, sections, products, media, validation | `website_pages`, `page_sections`, `catalog_items`, `media_assets` |
| PublicationService | Draft to published snapshots, rollback, cache invalidation, static bundle per publication and owner export (ADR-0009) | `publications`, `publication_pages`, export records (doc 04, Phase 3) |
| WorkflowService (was ProductionService, ADR-0009) | Leads, projects, versioned workflow templates, audited transitions, tasks and assignment, approvals, change requests, deliverables, handover checklist, quality checks, review tasks | Defined in doc 04 during Phase 3 step 2; replaces `production_jobs` and `production_events`; keeps `qa_results`, `review_tasks` |
| ProvisioningService (ADR-0009) | Creating a project from a template: business, starter website from blueprint and theme, owner invitation, order and entitlements | Writes through IdentityService, ContentService, OrderService and EntitlementService interfaces; owns no tables |
| DomainService | Domain records, DNS checks, SSL status, renewal reminders | `domains`, `domain_events`, `dns_checks` |
| EnquiryService | Public form intake, spam controls, status workflow | `enquiries`, `enquiry_events` |
| SupportService | Tickets and assignment | `support_tickets`, `support_messages` |
| NotificationService | Templates, queue, delivery log | `notifications`, `notification_templates` |
| IdentityService | Memberships, roles, staff, impersonation | `business_memberships`, `staff_profiles`, `impersonation_sessions` |
| AuditService | Append-only audit events | `audit_events` |

Rules between services:

1. Only PricingService reads `price_records`. Other modules call it. A lint rule and a code search check in CI will reject currency literals outside seed data and tests.
2. Only EntitlementService decides feature access. Server Actions call `entitlements.require(businessId, 'max_pages')` style checks.
3. OrderService is the only caller that writes entitlements after payment verification.
4. Only WorkflowService changes a project's state, and the database rejects transitions the project's template version does not allow (ADR-0009). Guards such as "payment verified" read OrderService state; they never trust the browser.

## 6. Data flow summaries

### 6.1 Quote, payment and provisioning

*Amended by ADR-0009.* The earlier flow started with a customer building a quote in the browser on the EDS marketing host. Quotes are now prepared by EDS staff, from a lead or a conversation, and the client pays a specific order through a payment link. Server-side pricing, snapshots and payment verification are unchanged.

```mermaid
sequenceDiagram
  participant E as EDS website
  participant L as Lead intake
  participant St as EDS staff (Admin)
  participant P as PricingService
  participant O as OrderService
  participant C as Client browser
  participant G as Paystack
  participant W as Webhook handler
  participant J as Job queue

  E->>L: Quote request (allow-listed origin, rate-limited)
  L-->>St: Lead in project queue
  St->>P: createQuote (catalogue lines, custom lines, payment schedule)
  P-->>St: Itemised quote with expiry
  St->>O: createOrder with snapshots (after client accepts)
  O-->>C: Payment link for this order
  C->>O: Open link
  O->>G: Initialize transaction (server amount)
  G-->>C: Hosted checkout
  C->>G: Pays
  G->>W: charge.success webhook (signed)
  W->>G: Verify transaction by reference
  W->>O: Mark paid if amount and currency match
  O->>J: Enqueue provisioning
  J->>J: Grant entitlements, mark project Funded, provision business, starter website and owner invitation, send receipt
```

Before Phase 6, a staff member may mark an order paid only in a labelled prototype mode with an audit entry (section 10), and provisioning is triggered by staff. What "payment link" means precisely is open (D-53).

### 6.2 Publication

```mermaid
flowchart LR
  Draft[Draft content] --> Validate[Schema validation and entitlement checks]
  Validate --> Qa[Automated quality checks]
  Qa --> Review{Flags for human review?}
  Review -- yes --> Human[Operator review]
  Review -- no --> Snapshot
  Human --> Snapshot[Immutable publication snapshot]
  Snapshot --> Activate[Activate snapshot for website]
  Activate --> Invalidate[Invalidate cache tags]
  Invalidate --> Notify[Notify customer]
  Snapshot --> Bundle[Static bundle for export]
```

### 6.3 Website export (ADR-0009)

1. Each publication also produces an immutable **static bundle**: HTML pages, theme CSS, approved published media, sitemap, robots file and a manifest with a checksum. It contains no scripts and no EDS-hosted assets, and forms default to mailto and WhatsApp with a documented, replaceable form `action`.
2. The owner requests **Export my website** in the Website Manager, or staff issue an expiring download link at handover. Links are signed and short-lived; every export is audited; only the owner role can export.
3. Export is never gated by an entitlement: available while active, for at least 90 days after a subscription lapses, and on request after that.
4. Tests scan every bundle for internal identifiers, tokens and unpublished content.
5. Live serving continues from the published snapshot (section 4). Serving live traffic from the bundle is an option to evaluate (D-52).

## 7. Scalability design

| Concern | Design |
|---------|--------|
| Read-heavy public traffic | Static or ISR HTML cached at the CDN, invalidated by tag on publication. Database is hit only on cache miss. |
| Host lookup latency | `domains` lookup cached in memory and edge config with short TTL (proposal; Vercel Edge Config pricing and limits to be verified). |
| Large tables | `enquiries`, `audit_events`, `payment_events`, `notification_log` are time-partitioned or archived after retention windows. |
| Connection pressure | Use Supabase pooling for serverless. Keep tenant renderer queries few and indexed. |
| Image cost | Fixed set of pre-generated sizes and modern formats, long cache lifetimes, content-hashed filenames. |
| Deployments | One deployment updates every tenant. Theme versions are pinned per website so theme upgrades roll out gradually. |
| Operator throughput | Queue-based production with automated checks reduces human review to flagged sites. |

## 8. Reliability and recovery

- **Backups:** Supabase Pro lists daily backups retained 7 days; Team lists 14 days. Point-in-time recovery pricing must be verified. **[Proposal]** add scheduled logical exports to separate storage and test restores quarterly.
- **Failed publication:** previous active snapshot stays live (atomic switch). Rollback is a pointer change.
- **Failed jobs:** retried with backoff, then moved to a visible dead-letter list for operators.
- **Webhook loss:** nightly reconciliation job lists pending payments and verifies them with Paystack.
- **Region/outage:** documented degraded mode serving cached pages; full multi-region is out of scope for 2027.

## 9. Environments

| Environment | Purpose | Data |
|-------------|---------|------|
| Local | Developer machines with Supabase local stack | Seed data only |
| Staging | Integration and pilot rehearsal | Synthetic data, Paystack test mode |
| Production | Live | Real customers, Paystack live mode |

Secrets live in environment variables managed by the hosting platform. `.env*` files are git-ignored. Paystack, Supabase service role, email and Vercel API credentials are never exposed to the browser.

## 10. Prototype labelling policy

**[Confirmed]** No fake payment success, domain registration or hosting status will be presented as production behaviour. Any stub (for example a manual registrar workflow or a Paystack test-mode flow) must be labelled in code, in UI (visible "Prototype" banner for staff), and in the release notes.

Under ADR-0009 this covers two interim behaviours explicitly: a staff "mark order paid" action before Paystack is live (labelled, audited, never shown to the client as a real payment), and the email outbox before the Resend account exists (messages shown as "not sent", never reported as delivered).

## 11. Open architecture questions

Tracked in [20-open-decisions.md](20-open-decisions.md): job runner, image pipeline, Supabase region, point-in-time recovery plan, Vercel Flat Rate CDN tier, wildcard preview domain approach, analytics tooling. The email provider is decided (Resend, ADR-0009). Raised by ADR-0009: engine public hostname (D-49), EDS website platform (D-50), live serving from bundles (D-52), payment link design (D-53), lead intake protection (D-54).
