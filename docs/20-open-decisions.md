# 20. Unresolved Business and Technical Decisions

**Status:** Open items for EDS review. Each item states why it matters, the options considered, a **recommendation** where the planning team has one, who should decide, and when it is needed. Nothing here is decided until EDS records the decision.

## 1. Decisions already recorded

| Decision | Date | Source |
|----------|------|--------|
| Customer websites use **custom domains first** from the pilot. Platform subdomains serve preview and staging | 20 Dec 2026 | Product owner |
| Planning artefacts delivered as a structured `docs` folder | 20 Dec 2026 | Product owner |
| No implementation, deployment or production integrations until the planning report is approved | 20 Dec 2026 | Master instruction |
| Product direction and delivery workflow baseline: engine is EDS's internal production and delivery system; website plus Website Manager are the deliverable; launch package is a time-limited offer; no public sign-up (invite-only owners); sales page on the EDS website reading prices from the engine; offers, versioned workflow templates and projects with database-enforced, audited transitions; Funded gate; approvals with version evidence; provisioning; static bundle export as a right; engine-first custom websites; client portals by project type; Resend behind an outbox; interim staff image approval; re-baselined Phase 3 | 21 Dec 2026 | Product owner, [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md) |
| Phase 2 (theme system) approved; human review items remain open. Phase 3 approved | 21 Dec 2026 | Product owner |
| No public calculator or itemised price list at launch. The EDS website (static HTML, CSS and JavaScript) shows the advertised offer's price, renewal and recurring prices read from the engine, plus a quote request form; add-ons and custom work are quoted by staff. Revisit only if repeated pricing questions or staff response time justify it | 21 Dec 2026 | Product owner, [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md) decision 3 |
| D-56: staff may provision a business (business, starter website, owner invitation) before the project is funded, as an audited staff action marked early; the Funded gate still blocks generation and publication | 23 Dec 2026 | Product owner |

## 2. Needed before Phase 1 code starts

These block foundation work or would cause rework if answered late.

| ID | Decision | Why it matters | Options | Recommendation | Decider |
|----|----------|----------------|---------|----------------|---------|
| D-01 | Approve the stack: Next.js and TypeScript, Supabase, Vercel, Paystack (doc 02) | Everything depends on it | Approve, approve with changes, request alternative evaluation | Approve with the stated mitigations and the documented Cloudflare migration option | EDS leadership |
| D-02 | Data residency and Supabase region | Latency from Nigeria, legal position on cross-border transfer | Nearest available region, EU, others | Measure latency from Nigeria to candidate regions with a test project, then decide with counsel | Technical lead and counsel |
| D-03 | Team composition and responsibilities (the twelve roles) | Sets schedule and risk | In-house, contractors, mixed | EDS to state who fills each role and where external help is needed (security review, payments, design). **Partly answered 21 Dec 2026:** one builder today, a team to follow; the workflow assigns by project owner and task (ADR-0009) | EDS leadership |
| D-04 | Legal entity and ownership of accounts (Supabase, Vercel, Paystack, registrar, email provider) | Accounts must belong to EDS, not individuals | n/a | Create all under EDS-owned email addresses with MFA and a shared recovery process | EDS leadership |
| D-05 | Definition of "published website" for the 20,000 target | Drives metrics and the incentive to finish domain steps | A: serving on the customer's own domain. B: serving anywhere including preview | A (custom domain serving) | Product owner |
| D-06 | Eligible domain extensions in the flagship package and treatment when a customer chooses another extension | The price of the package and the domain cost of goods | `.ng` only, `.com.ng`, `.com`, others, price-difference model | Decide after obtaining wholesale prices (D-23). Express in `product_included_items` metadata so it can change without code | Product owner and finance |
| D-07 | Flagship package price and currency policy stays NGN, baseline ₦47,500 entered as seed data | The price remains a data value | Keep baseline, adjust before launch | Keep as approved baseline. Re-examine after the cost model uses real domain costs and exchange rates | Finance |
| D-08 | Authentication methods for customers: email and password, magic link, phone OTP | Fits low-technical users on phones. SMS cost and reliability | Email only, email plus phone OTP | Email (password or magic link) at pilot, validate phone OTP delivery and cost in Nigeria before adding. **Partly decided 21 Dec 2026:** owner accounts are invitation-only, with no public sign-up (ADR-0009); the sign-in method recommendation stands | Product owner |
| D-09 | Design direction and who designs the 18 themes | Largest design workload | In-house, commissioned designers, hybrid | Decide before Phase 2. Fund at least one design lead. Start with three themes per two industries to prove the system | EDS leadership |

## 3. Business decisions (before the phase noted)

### 3.1 Commercial policy

| ID | Decision | Needed by | Options and recommendation |
|----|----------|-----------|----------------------------|
| D-10 | Refund and cancellation policy: windows, partial refunds after work begins, non-refundable third-party costs (domain, theme) | Phase 5 | Recommendation: staged policy, full refund before production starts, partial after onboarding begins, domain registration costs non-refundable once registered, with the domain still released to the customer. Needs counsel |
| D-11 | Support tiers and what the base package includes (channels, response targets, hours) | Phase 3 | Recommendation: base package gets self-service guides plus ticket support with stated target, WhatsApp-assisted as a paid maintenance entitlement. No unlimited promise |
| D-12 | Tax and VAT: whether prices are shown inclusive or exclusive, invoicing format, tax identification, handling of fees | Phase 5 | Needs EDS accountant. System supports both |
| D-13 | Quotation validity period | Phase 5 | Recommendation: short validity (for example 7 days) for public quotes, longer for assisted sales. *Under ADR-0009 all quotes are staff-prepared (assisted) and there is no public calculator at launch, so the "public quote" case does not apply* |
| D-14 | Price-change policy for renewals: notice period, consent requirement, grandfathering of customers | Phase 5 | Recommendation: at least 30 days written notice before a renewal at a higher price, explicit consent only if the change exceeds a stated threshold or terms require it. Needs counsel and consumer-protection review |
| D-15 | Add-on proration: aligned to the hosting anniversary or independent term | Phase 5 | Recommendation: add-ons with recurring fees align to the customer's anniversary with a first-period prorated charge shown on the quote |
| D-16 | Premium theme policy: refund terms, whether purchase is per business, transferable on switching, support for retired themes | Phase 2 | Recommendation: perpetual for the business while it has active hosting, no cash refund once applied and published, retired themes continue to render for a stated period. **Partly superseded 21 Dec 2026 (ADR-0009):** the licence is perpetual for that business's own website, including after leaving EDS (via the export), and is not transferable or resellable. Refund and retired-theme parts remain recommendations. Licence wording needs counsel (D-28) |
| D-17 | Hosting terms: fair-use limits (bandwidth, storage, number of images), grace period after expiry, suspension behaviour, data retention before deletion | Phase 3 | Needed to protect cost (doc 17). Recommendation: publish simple fair-use limits and monitor, with notices before any action. **Partly decided 21 Dec 2026 (ADR-0009):** website export stays available for at least 90 days after a lapse, and on request after that. Fair use, grace period, suspension behaviour and deletion timing remain open |
| D-18 | Domain ownership policy and release commitments (registrant model, time to provide authorisation code) | Phase 4 | Recommendation: customer as registrant where possible, written beneficial control statement otherwise, release within a stated number of business days regardless of hosting status. Needs counsel |
| D-19 | Acceptable use policy and takedown procedure for customer sites | Phase 4 | Counsel to draft. Operations to define response times |
| D-20 | Use of AI for content drafting: allowed slots, disclosure to customers, provider, data sharing terms | Phase 4 | Recommendation: pilot without AI drafting or with a narrow approved set, evaluate quality and claims risk before widening. If used, customer approval is mandatory |
| D-21 | Referral and partner programme mechanics (rewards as entitlements or cash) | Phase 10 | Defer. The entitlement admin grant mechanism already supports reward grants |
| D-22 | Pilot definition: number and type of pilot businesses, success criteria, duration, pricing for the pilot | Phase 8 | EDS leadership to define. Recommend recruiting at least a few businesses from each of the six industries |

### 3.2 Supplier and external information to obtain

| ID | Item | Needed by | Notes |
|----|------|-----------|-------|
| D-23 | Registrar shortlist, wholesale price per extension, reseller API availability and capabilities, `.ng` registration requirements, transfer-out process | Phase 4 (earlier for D-06) | Research with named providers. **No capability to be assumed until verified in writing or documentation** |
| D-24 | Vercel Flat Rate CDN tiers and enterprise terms, region performance for Nigeria | Phase 8 | Ask Vercel. Compare with Cloudflare for SaaS |
| D-25 | Supabase point-in-time recovery and backup pricing, compute sizing from load tests | Phase 8 | Check current pricing and test |
| D-26 | Paystack: account activation timeline, settlement terms, fee treatment including VAT on fees, refund support by channel, subscription and recurring charge terms, webhook IP ranges | Phase 6 | Obtain written confirmation |
| D-27 | Business email provider (for the mailbox add-on) and wholesale cost | Phase 5 (for pricing the add-on) | Candidates to evaluate. Not selected |
| D-28 | Legal counsel engagement: terms, privacy notice, processing terms, breach notification, retention periods | Phase 3 start | Start now because drafts take time |

## 4. Technical decisions

| ID | Decision | Needed by | Options | Recommendation |
|----|----------|-----------|---------|----------------|
| D-30 | Transactional email provider | Phase 3 | Resend, Postmark, SendGrid, Amazon SES | Start with Resend behind an interface (verified list prices in doc 17). Test deliverability to common Nigerian mailbox providers before committing. **Decided 21 Dec 2026 (ADR-0009):** Resend behind `EmailSender`, with a visible "not sent" outbox until the EDS account and verified domain exist. The deliverability test still applies before the pilot |
| D-31 | Background job runner | Phase 1 (interface) and Phase 4 (full use) | Inngest, Trigger.dev, Postgres queue (pg-boss or Supabase Queues) | Prototype with a Postgres-backed queue behind the `JobQueue` interface (no new vendor, lower cost). Re-evaluate when job complexity grows |
| D-32 | Image pipeline | Phase 3 | Pre-generate variants at upload with platform image optimisation, or an external image CDN | Pre-generate fixed variants (predictable cost). Re-evaluate at 1,000 tenants |
| D-33 | Public delivery of media: signed URLs on private bucket or public published-media bucket populated at publish time | Phase 3 | | Public published-media bucket for cacheability and cost, private originals bucket |
| D-34 | Preview URL design: wildcard subdomain or signed path on a single host | Phase 2 | | Signed, expiring path on a dedicated preview host first (no wildcard dependency). Wildcard later if needed |
| D-35 | Rate limiting store | Phase 1 | Managed Redis-compatible service, database-backed limiter, platform edge rules | Platform edge rules plus a database-backed limiter for low-volume sensitive actions. Revisit at scale |
| D-36 | Analytics for tenant sites and the EDS site (privacy-conscious). *The EDS website is outside this application (ADR-0009); its analytics are decided with D-50* | Phase 3 (basic counts), later (advanced) | Cookieless aggregate analytics (self-hosted or hosted), first-party event table | First-party aggregated counts in the database for pilot (page views per site per day, enquiries), avoid third-party scripts. Evaluate a privacy-focused vendor for the advanced analytics add-on |
| D-37 | Malware and content scanning tool for uploads | Phase 3 | Hosted scanning API, self-hosted engine | Select based on price and Nigerian latency. Required before publishing uploads publicly. **Interim policy 21 Dec 2026 (ADR-0009):** until a tool is chosen, EDS staff approve each image before it can be published or exported |
| D-38 | Observability stack (error tracking, logs, uptime) | Phase 1 | Sentry-class tool plus platform logs | Choose a small set and price it (doc 17 unpriced items) |
| D-39 | Recovery objectives (RPO and RTO) and backup plan | Phase 8 | | Propose RPO of 24 hours or better for pilot, tighter with point-in-time recovery. Needs business input on acceptable loss |
| D-40 | Customer-site integrations: whether customer prices on public sites are informational only at launch | Phase 3 | Informational only, or online ordering add-on later | Informational only in the base package. Ordering and payments on customer sites are separate add-ons with their own security review |
| D-41 | Whether EDS staff can publish theme code without a developer release | Phase 2 | | No. Only catalogue metadata and pricing are editable at runtime |
| D-42 | Rich text format and sanitisation approach | Phase 3 | Block-based JSON with marks, restricted Markdown | Block-based JSON with limited marks |
| D-43 | Internationalisation: languages beyond English, right-to-left | Phase 3 | English only, plus Nigerian languages later | English only at launch. Structure copy so translation is possible |
| D-44 | Search and filter engine for large catalogues (properties, menu) | Phase 3 | Postgres full text and trigram, external search | Postgres (sufficient at expected scale) |
| D-45 | Staff authentication: SSO or MFA only | Phase 1 | | MFA enforced. SSO if the plan includes it later. **Implemented in Phase 1:** TOTP MFA, enforced in the database ([ADR-0004](decisions/0004-server-data-access-and-staff-mfa.md)) |
| D-46 | Whether to keep Vercel as the long-term host or plan a migration | Phase 8 | Stay, hybrid with Cloudflare CDN, full migration | Decide using measured pilot bandwidth and quotes (D-24) |
| D-47 | Monorepo tooling and package manager | Phase 1 | Turborepo with pnpm, Nx | Turborepo with pnpm. **Phase 1 used Turborepo with npm workspaces** ([ADR-0001](decisions/0001-phase-1-stack-and-tooling.md)); switching to pnpm remains possible |
| D-48 | Design system documentation tooling | Phase 1 | Storybook, alternatives | Storybook or equivalent. **Phase 1 used an in-app `/design-system` catalogue** ([ADR-0001](decisions/0001-phase-1-stack-and-tooling.md)) |

### 4.1 Raised by ADR-0009 (need product owner approval)

| ID | Decision | Needed by | Options | Recommendation |
|----|----------|-----------|---------|----------------|
| D-49 | Hostname for the engine's public surfaces (theme showcase, price endpoint, lead intake), now that `everydaydigital.ng` is the EDS website | Phase 3, before the EDS website consumes the engine | A subdomain such as `themes.` or `launch.everydaydigital.ng`; serve under `app.` | A dedicated public subdomain, so caching and abuse rules stay separate from the authenticated app |
| D-50 | EDS website platform and ownership, and whether it adopts the EDS design system (FR-PLAT-04) | Phase 3, before the price endpoint contract is fixed | Existing site unchanged; restyle with the design system; rebuild | Keep the existing site and integrate through the two endpoints; adopt design tokens later if useful. **Answered 21 Dec 2026:** the site is static HTML, CSS and JavaScript, so it calls the engine from the browser (CORS limited to its origins). Still to note: hosting provider and who edits it. Design system adoption remains optional |
| D-51 | Contents of the "engine or code" checklist used at the proposal stage | Before the first custom project runs on the `custom_website` template | n/a | Start with: online checkout, member logins, complex integrations, app-like behaviour, content types the engine cannot model |
| D-52 | Live serving from static bundles versus the snapshot renderer, and retention of older bundles | Phase 3 step 5 | Keep snapshot rendering and use bundles for export only; serve from bundles on object storage and CDN | Export only at first; measure cost in doc 17 before changing live serving. Keep the latest bundle, regenerate older ones on demand |
| D-53 | Meaning of "Paystack payment links" | Phase 6 | EDS-generated link per order (server-initialised transaction, settlement verified by webhook and verify API); Paystack static Payment Pages | EDS-generated link per order, so amounts come from the order snapshot and verification follows doc 15. Static Payment Pages do not tie payment to an order |
| D-54 | Lead intake protection and lead data retention | Phase 3, before the EDS website posts leads | Honeypot and rate limit; plus a challenge provider; allow-listed origins | Honeypot, rate limit, server-side validation and CORS limited to the EDS website origins first (the origin check is not authentication, because a public static site cannot hold a secret); add a challenge only if spam appears. Retention period with counsel (D-28) |
| D-55 | Staff roles and capabilities as the team grows (for example designer, developer, project manager), and which existing roles perform the new Phase 3 actions | Phase 3 step 2 | Map to existing roles; add roles | Map to existing roles now (doc 12 proposal); add roles only when a template needs one |
| D-56 | Whether staff may provision a business before payment so onboarding starts earlier (the earlier doc 10 text allowed onboarding before payment) | Phase 3 step 3 | Provision only after Funded; allow early provisioning with no generation or publication before Funded | Allow early provisioning as a staff action, audited, with the Funded gate still blocking generation and publication. **Decided 23 Dec 2026 as recommended** (section 1) |
| D-57 | Who can approve on the client side: owner only, or owner-designated staff | Phase 3 step 4 | Owner only; owner plus designated staff | Owner only at first; designated approvers later with the staff accounts add-on |
| D-58 | How a product is marked as publicly advertised, so the price endpoint returns the advertised offer only and not the whole catalogue (`public_price_list` currently includes every active product, add-ons included) | Phase 3, before the price endpoint is built | A flag on the product; a platform setting naming the advertised offer; a separate view | A flag or setting managed in Pricing and Commercial Settings, audited, so ending the offer is a data change. The endpoint also returns renewal and recurring prices and the read time. **Implemented 21 Dec 2026:** `commercial_products.is_advertised` (migration `20261221000900`), `public_price_list` shows advertised, active, priced products only; add-ons cannot be advertised; admin staff change it through `setProductAdvertised`, audited. The Pricing and Commercial Settings screen that exposes the toggle arrives with the admin UI |

## 5. Confirmed requirements versus assumptions ledger

### 5.1 Confirmed (stated by EDS in the master instruction or recorded decisions)

- Product identity, positioning, campaign message, 20,000 business target in 2027.
- Internal production engine with customer self-service, not an unrestricted public builder. *Clarified by ADR-0009:* the engine is EDS's internal production and delivery system; the customer-facing part is the Website Manager (and project portal) delivered to clients; there is no public self-service sign-up or checkout.
- The Business Launch Package is a time-limited offer; the engine also serves EDS's custom website and app work (ADR-0009).
- Offers, versioned workflow templates and projects; database-enforced, audited transitions; Funded gate; approvals with version evidence; priced change requests; handover checklist; accountable staff owner per project (ADR-0009).
- Website export as a right: static bundle, owner-only, at least 90 days after a lapse; no repository per client; perpetual non-transferable theme licence for the client's own site (ADR-0009).
- Flagship package contents and the separation of the landing page from the five pages.
- ₦47,500 as the approved initial baseline price, held in the central pricing engine, not hardcoded.
- Central pricing and commercial rules engine with administrator controls, versioning, scheduling, snapshots and audit.
- Theme catalogue with Essential, Premium and Exclusive classes, six industries, at least three themes each, content and presentation separation, safe switching, customer customisation limits.
- Customer Website Manager and EDS Administration capabilities as listed.
- Production workflow steps, AI content approval, no invented claims.
- Add-on catalogue and backend-enforced entitlements.
- Domain and hosting requirements, customer domain ownership, no hostage.
- Payments with Paystack evaluation, backend verification, snapshots, gateway fees separate.
- Technical principles, multi-tenancy with RLS and isolation testing, security and privacy requirements.
- Phased delivery with approval gates. No implementation before approval. Prototype labelling for simulated functions. Secrets in environment variables.
- Custom-domain-first and docs folder delivery (recorded decisions).

### 5.2 Assumptions made in this documentation (to validate)

| ID | Assumption | Where used | How to validate |
|----|-----------|-----------|-----------------|
| A-01 to A-05 | Product assumptions | Doc 01 section 8 | Pilot research |
| A-06 | Traffic of 500 to 5,000 page views per site per month, 0.6 MB and 10 requests per view | Doc 17 | Pilot telemetry |
| A-07 | 10 MB database and 200 to 500 MB media per tenant | Doc 17 | Pilot telemetry |
| A-08 | 0.3% enquiry conversion, three system emails per tenant per month | Doc 17 | Pilot telemetry |
| A-09 | 25% human review rate, 30% DNS assistance, 0.5 tickets per site per year | Doc 17 section 7.2 | Pilot operations log |
| A-10 | Eighteen launch themes (two Essential and one Premium per industry) | Doc 07 | Product and design decision |
| A-11 | Single Supabase project and single Vercel project suffices through 20,000 tenants with tier upgrades | Docs 02, 14, 17 | Load testing in Phase 8 |
| A-12 | Invoice-and-link renewals are acceptable for the pilot | Doc 15 | Pilot renewal data |
| A-13 | Customers can be registrants for domains in the chosen registrar and extension | Doc 14 | Registrar research (D-23) |
| A-14 | Paystack fee and feature descriptions remain as read on 20 Dec 2026 | Docs 15, 17 | Re-verify at implementation |

### 5.3 Items stated as unknown, not assumed

- Registrar APIs, domain wholesale prices, `.ng` constraints.
- Vercel Flat Rate CDN tier prices and function compute rates.
- Supabase point-in-time recovery pricing.
- Paystack settlement timelines, VAT on fees, refund support by channel.
- Nigerian legal requirements (data protection, tax, consumer, domain), which require counsel.
- Exchange rate policy and supplier payment arrangements.
- Team size and composition (partly known: one builder today, a team to follow).

## 6. How decisions will be recorded

Each decision becomes a short Architecture Decision Record in `docs/decisions/` (ID, date, decision, alternatives, consequences, decider) once Phase 1 begins. Until then this document is the register and should be updated with the outcome beside each item.
