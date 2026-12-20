# EDS Business Launch Engine

The operational engine that lets Everyday Digital Services (EDS, everydaydigital.ng) produce, manage and renew professional websites for small businesses, with a 2027 ambition of 20,000 published businesses.

> Your Business. Your Website. Your Digital Future.

## Status: Phase 2 (theme system) implemented, awaiting review

The planning documents were approved. Phase 1 (foundations) is committed. Phase 2 of [docs/18-development-milestones.md](docs/18-development-milestones.md) has been built on top of it.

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
- A theme catalogue at /themes with public sample previews, and a signed-token draft preview on a separate preview host.
- Theme switching on a draft with a compatibility report, no content mutation (verified by content hash for every theme pair in an industry), and a customisation panel.
- A theme quality gate (contrast, markup, CSS budget, section-by-variant render matrix, axe) that every launch theme passes in CI.
- Tenant site hostnames still return 404 until publication is built in Phase 3.

**Nothing is deployed and no external service is connected.** Running against a real Supabase project needs EDS-owned accounts (decision D-04). Architecture decisions taken during implementation are in [docs/decisions](docs/decisions/README.md). See [CONTRIBUTING.md](CONTRIBUTING.md) to run the project.

## Product boundary

This is an internal website production and customer management engine with customer self-service. It is **not** an unrestricted public website-building SaaS. EDS controls the production framework, approved themes, infrastructure, integrations and commercial offerings. Customers manage their own business content through the EDS Website Manager.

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
| 09 | [Customer journey](docs/09-customer-journey.md) | Business customer journey and visitor journeys by industry |
| 10 | [Production workflow](docs/10-production-workflow.md) | State machine, generation, automated checks, review, throughput |
| 11 | [Website Manager wireframes](docs/11-wireframes-website-manager.md) | Customer dashboard screen descriptions |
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
| `apps/web` | Next.js app serving the marketing site, Website Manager, EDS Admin and (from Phase 3) tenant sites, routed by hostname |
| `packages/db` | Database interface, actor context (`withActor`), postgres.js and PGlite adapters, test harness |
| `packages/domain-pricing` | Money, price calculation, catalogue and price-version service |
| `packages/domain-entitlements` | Effective entitlements and feature gates |
| `packages/domain-identity` | Role model, capabilities, identity loading |
| `packages/observability` | Structured JSON logging with request correlation and redaction |
| `packages/ui` | Design tokens and primitives |
| `packages/seed` | Reference data and initial catalogue |
| `supabase/migrations` | SQL migrations (schema, RLS, functions) |
| `tooling/scripts` | CI guard scripts |
| `docs` | Planning documents and decision records |

## Approval gate

Each phase starts only on written approval. Phase 3 (doc 18) starts only once Phase 2 has been reviewed and approved, including the design review and accessibility report that Phase 2 requires.
