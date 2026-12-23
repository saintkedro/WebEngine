# EDS Business Launch Engine

The production and delivery engine of Everyday Digital Services (EDS, everydaydigital.ng), a web development company. EDS uses it to produce client websites from blueprints, themes and structured content instead of from scratch, and each client receives a working website plus the EDS Website Manager to run it. Its first offer is the time-limited Business Launch Package, with a 2027 ambition of 20,000 published businesses; the same workflow serves EDS's custom website and app projects ([ADR-0009](docs/decisions/0009-product-direction-and-delivery-workflow.md)).

> Your Business. Your Website. Your Digital Future.

## Status: Phase 3 (client delivery and Website Manager) in progress, step 3 in review

The planning documents were approved. Phase 1 (foundations) is committed. Phase 2 (theme system) was approved by the product owner on 21 December 2026; its human review items (design review of each theme, keyboard and screen-reader review, throttled-device performance run) remain open. Phase 3 is approved and re-baselined by [ADR-0009](docs/decisions/0009-product-direction-and-delivery-workflow.md): step 1 (decision record), step 2 (workflow spine) and step 3 (provisioning) are built; step 3 is awaiting review. See [docs/18-development-milestones.md](docs/18-development-milestones.md).

**Phase 3 so far:**

- Workflow spine: versioned workflow templates (launch package, custom website) and projects with database-enforced, audited transitions, the Funded gate, tasks and approvals.
- Provisioning in EDS Admin (Projects): staff create a project, provision the client's business, create a starter website in the theme and palette they choose, and invite the owner. Allowed before funding as an audited staff action (D-56). Owners accept by following their invitation link and choosing a password.
- Public sign-up removed; self-service business creation dropped from the database.
- Invitation emails are sent through Supabase Auth only when `SUPABASE_SERVICE_ROLE_KEY` is set on the server; otherwise invitations are recorded and shown as not sent. The Supabase project settings this needs are in [doc 10, Provisioning](docs/10-production-workflow.md).

**Phase 1:**

- Monorepo (`apps/web`, `packages/*`) with CI: price-literal scan, privileged-import guard, typecheck, lint, tests, build, secret scan.
- Database migrations for identity, tenancy, audit, the commercial catalogue (versioned prices with approval workflow) and entitlements, all under Row Level Security.
- A tenant isolation and governance test suite that runs every migration and policy in CI.
- Customer and staff sign-in (Supabase Auth), with MFA enforced for staff in the database.
- Design tokens and primitives, with a catalogue at `/design-system`.
- A seed that publishes the ₦47,500 baseline through the same approval workflow an administrator uses.

**Phase 2:**

- A versioned content model (pages, sections, brand and display settings) validated by Zod schemas, with six industry blueprints and realistic sample content that never invents testimonials or prices.
- A theme contract and registry, base section renderers and 12 Essential themes (two per industry) that differ by palette, type, shape and layout variants and ship no client JavaScript.
- A theme catalogue at `/themes` with public sample previews, and a signed-token draft preview on a separate preview host.
- Theme switching on a draft with a compatibility report, no content mutation (verified by content hash for every theme pair in an industry), and a customisation panel.
- A theme quality gate (contrast, markup, CSS budget, section-by-variant render matrix, axe) that every launch theme passes in CI.
- Tenant site hostnames still return 404 until publication is built in Phase 3.

**Nothing is deployed.** A development Supabase project can be connected locally ([ADR-0008](docs/decisions/0008-supabase-connection-and-api-grants.md)); no other external service is connected. Staging and production need EDS-owned accounts (decision D-04). Architecture decisions taken during implementation are in [docs/decisions](docs/decisions/README.md). See [CONTRIBUTING.md](CONTRIBUTING.md) to run the project.

## Product boundary

This is EDS's internal website production and delivery engine, and its output is a client deliverable: a working website and the EDS Website Manager. It is **not** an unrestricted public website-building SaaS. EDS controls the production framework, approved themes, infrastructure, integrations and commercial offerings. Clients manage their own business content through the EDS Website Manager.

Baseline decisions ([ADR-0009](docs/decisions/0009-product-direction-and-delivery-workflow.md)):

- **No public sign-up.** Owners are invited when EDS provisions their business.
- **Sales happen on the EDS website**, which reads prices from the engine and sends quote requests to it as leads.
- **One workflow model** for every engagement: offers, versioned workflow templates (launch package, custom website, later apps) and projects with audited transitions, approvals and payment gates.
- **No lock-in.** Clients can download their published website and use it without EDS; export is never a paid feature.
- **Engine first.** Custom websites are built on the engine with bespoke themes; bespoke-code projects get a project portal.

Non-negotiable rules carried through every document:

1. All commercial prices live in the central pricing engine. None are hardcoded. The baseline flagship price (₦47,500) is data, changeable by an administrator without a code change.
2. Payments and entitlements are verified and enforced on the server, never from a browser success message.
3. Every business is isolated from every other business at the database and application level.
4. Themes change presentation only. Customer content is never lost by switching themes.
5. Nothing is invented: no fake payments, domain registrations, hosting status, testimonials, awards or claims. Prototypes are labelled.
6. Secrets live in environment variables and are never committed.

## Documentation index

| # | Document | Contents |
|---|----------|----------|
| 01 | [Product requirements](docs/01-product-requirements.md) | Personas, scope, functional and non-functional requirements, confirmed versus assumed |
| 02 | [System architecture](docs/02-system-architecture.md) | Stack evaluation with alternatives, cost and risks, logical architecture, request flows |
| 03 | [Database ERD](docs/03-database-erd.md) | Entity relationship diagrams by context (full file: [erd.mmd](docs/diagrams/erd.mmd)) |
| 04 | [Database schema](docs/04-database-schema.md) | Tables, enums, indexes, Row Level Security outline |
| 05 | [Application modules](docs/05-application-modules.md) | Monorepo layout, package boundaries, route groups, CI gates |
| 06 | [Tenant isolation](docs/06-tenant-isolation.md) | Isolation layers and the cross-tenant leakage test plan |
| 07 | [Theme architecture](docs/07-theme-architecture.md) | Theme contract, blueprints, customisation, switching and migration |
| 08 | [Pricing engine](docs/08-pricing-engine.md) | Central pricing, versioning, quotations, snapshots, admin controls |
| 09 | [Customer journey](docs/09-customer-journey.md) | Client journeys (launch package and custom website) and visitor journeys by industry |
| 10 | [Production workflow](docs/10-production-workflow.md) | Workflow templates, launch package template, generation, automated checks, review, throughput |
| 11 | [Website Manager wireframes](docs/11-wireframes-website-manager.md) | Client dashboard modules and screen descriptions |
| 12 | [EDS Admin wireframes](docs/12-wireframes-eds-admin.md) | Administration screen descriptions and role matrix |
| 13 | [Add-ons and entitlements](docs/13-addon-entitlements.md) | Purchase and activation flow, backend enforcement |
| 14 | [Domain and hosting](docs/14-domain-hosting.md) | Domain workflows, ownership policy, shared hosting, backups |
| 15 | [Payments](docs/15-payments.md) | Paystack integration, verification, webhooks, refunds, renewals |
| 16 | [Security and privacy](docs/16-security-privacy.md) | Controls, privacy by design, retention, deletion, operations |
| 17 | [Infrastructure cost model](docs/17-infrastructure-cost-model.md) | Scenarios from 100 to 20,000 businesses, assumptions, verified prices |
| 18 | [Development milestones](docs/18-development-milestones.md) | Ten phases, dependencies, gates |
| 19 | [Risk register](docs/19-risk-register.md) | Risks, mitigations, owners |
| 20 | [Open decisions](docs/20-open-decisions.md) | Unresolved decisions and the confirmed-versus-assumed ledger |

## Conventions used in the documents

- **[Confirmed]** was stated by EDS in the master project instruction or recorded as a decision.
- **[Assumption]** is a working assumption that must be validated.
- **[Proposal]** is a recommendation from the planning team that is not yet agreed.
- Supplier prices were read from public supplier pages on 20 December 2026 and must be re-verified before procurement.

## Repository layout

| Path | Contents |
|------|----------|
| `apps/web` | Next.js app serving the public theme showcase, Website Manager, EDS Admin, the preview host and (from Phase 3) tenant sites, routed by hostname. The offer's sales page lives on the EDS website ([ADR-0009](docs/decisions/0009-product-direction-and-delivery-workflow.md)) |
| `packages/db` | Database interface, actor context (`withActor`), postgres.js and PGlite adapters, test harness |
| `packages/domain-pricing` | Money, price calculation, catalogue and price-version service |
| `packages/domain-workflow` | Workflow templates (launch package, custom website), template sync, projects, tasks, approvals, provisioning and owner invitations |
| `packages/domain-entitlements` | Effective entitlements and feature gates |
| `packages/domain-identity` | Role model, capabilities, identity loading |
| `packages/observability` | Structured JSON logging with request correlation and redaction |
| `packages/ui` | Design tokens and primitives |
| `packages/content-model` | Content schemas, design tokens, industry blueprints, sample content, theme manifest builder |
| `packages/theme-kit` | Theme manifest schema, base section renderers, site renderer and base CSS |
| `packages/theme-registry` | Registry of bundled themes (manifests) and the renderer loader |
| `packages/theme-quality` | Theme quality gate (contrast, markup, CSS, render matrix, accessibility) |
| `packages/domain-content` | Draft website creation and loading, content hash |
| `packages/domain-themes` | Registry sync, catalogue, switch planning and apply, customisation |
| `themes/*` | The 12 Essential theme packages |
| `packages/seed` | Reference data, initial catalogue and theme registry sync |
| `supabase/migrations` | SQL migrations (schema, RLS, functions) |
| `tooling/scripts` | CI guard scripts |
| `docs` | Planning documents and decision records |

## Approval gate

Each phase starts only on written approval, and Phase 3 proceeds step by step: each step is reviewed before the next begins. Phase 3 step 4 (dashboard shell) starts once step 3 (provisioning) is approved. The Phase 2 human review items stay open until they are completed and reported.
