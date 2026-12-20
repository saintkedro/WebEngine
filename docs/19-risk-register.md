# 19. Risk Register

**Status:** Initial register for review. Ratings are planning judgements, not measurements. Impact and likelihood use a three-level scale (Low, Medium, High) plus Critical for impact. Owners are **roles**, to be replaced with named people.

## 1. Scoring

| Score | Meaning |
|-------|---------|
| Critical impact | Legal exposure, loss of customer data or money, or business failure |
| High impact | Major delay, major cost, or serious customer harm |
| Medium impact | Noticeable cost, delay or quality issue |
| Low impact | Minor |

Priority = judgement combining impact and likelihood. P1 requires a mitigation owner and review each milestone.

## 2. Register

### 2.1 Security and privacy

| ID | Risk | Impact | Likelihood | Priority | Mitigation | Owner (role) | Trigger or indicator |
|----|------|--------|------------|----------|-----------|--------------|----------------------|
| R-01 | Cross-tenant data exposure through RLS, function or cache error | Critical | Medium | P1 | RLS everywhere with schema coverage test, isolation matrix tests, composite foreign keys, private cache headers, independent penetration test before pilot, bug bounty or disclosure channel later | Security engineer | Any failing isolation test, anomaly alert |
| R-02 | Service role key or other secret exposed | Critical | Low | P1 | Server-only modules, secret scanning, rotation runbook, least-privilege tokens | DevOps | Scanner alert |
| R-03 | Forged or replayed payment webhooks leading to free features | High | Medium | P1 | Signature verification, verify by API, amount equality, idempotency, reconciliation | Payments lead | Signature failures, mismatches |
| R-04 | Malicious upload or XSS on customer sites | High | Medium | P1 | Content sniffing, re-encoding, no SVG, strict CSP, sanitised rich text, scanning | Security engineer | Scanner findings |
| R-05 | Staff account takeover or insider misuse | High | Low | P1 | MFA, least privilege, audit, impersonation limits, access reviews | Security engineer | Unusual admin activity |
| R-06 | Non-compliance with Nigerian data protection obligations (notices, lawful basis, rights, breach notification, cross-border transfer) | High | Medium | P1 | Counsel review before launch, data inventory, processor terms, export and deletion workflows, incident runbook | Product owner with counsel | Regulator guidance changes |
| R-07 | Abuse of the platform for phishing, scams, illegal content or impersonation (fraud sites purchased with real payments) | High | Medium | P1 | Human review sampling, risk scoring, claims checks, acceptable use terms, takedown procedure, report channel, payment identity checks | Operations lead | Reports, repeated flags |

### 2.2 Commercial and financial

| ID | Risk | Impact | Likelihood | Priority | Mitigation | Owner | Indicator |
|----|------|--------|------------|----------|-----------|-------|-----------|
| R-08 | Wrong or stale price charged or promised (pricing bug, admin mistake) | High | Medium | P1 | Server-side calculation, approvals, price preview and thresholds, snapshot immutability, property-based tests, audit | Product owner | Mismatch alerts |
| R-09 | Unit economics fail: domain cost, support load or bandwidth exceed margins at the fixed launch price | High | Medium | P1 | Cost model (doc 17), per-extension domain cost data, fair-use limits, usage rollups, operator time tracking, price changes via the pricing engine | Finance lead | Cost per tenant rising |
| R-10 | Currency depreciation raises dollar-billed infrastructure and wholesale domain costs relative to naira revenue | High | High | P1 | Track costs in USD and NGN, review prices regularly (engine supports quick changes with notice), negotiate annual terms, consider foreign-currency payment options for suppliers | Finance lead | Exchange rate moves |
| R-11 | Renewal revenue leakage: Paystack subscription retry limits, failed charges, customers not renewing | Medium | High | P2 | Invoice-and-link renewals, dunning, multiple reminders, annual plans, track renewal funnel | Payments lead | Renewal rate |
| R-12 | Refund and chargeback exposure for completed services (themes, domains registered) | Medium | Medium | P2 | Clear policy, staged fulfilment, evidence retention, approval workflow | Finance lead | Refund requests |
| R-13 | Price-change notice and consent obligations not honoured on renewals (customer disputes, regulator complaints) | Medium | Medium | P2 | Notice model, consent records, renewal blocked until policy satisfied | Product owner | Complaints |
| R-14 | Tax and invoicing requirements not met (VAT, receipts, e-invoicing) | Medium | Medium | P2 | Accountant review before launch, configurable tax rules | Finance lead | Audit findings |

### 2.3 Technical and infrastructure

| ID | Risk | Impact | Likelihood | Priority | Mitigation | Owner | Indicator |
|----|------|--------|------------|----------|-----------|-------|-----------|
| R-15 | Delivery bandwidth costs far above plan at scale (dominant cost) | High | Medium | P1 | Page weight budgets, caching, image variants, Flat Rate CDN or enterprise terms, CDN migration option, fair-use limits, early pilot measurement | Technical lead | Cost per tenant, bytes per view |
| R-16 | Vendor lock-in or pricing change (Vercel, Supabase) | Medium | Medium | P2 | Business logic in packages, export tooling, Postgres standard features, documented migration options (Cloudflare, self-hosting) | Technical lead | Supplier announcements |
| R-17 | Single shared database becomes a bottleneck or single point of failure | High | Medium | P1 | Indexing, query budgets, partitioning, connection pooling, compute tier upgrades, read replica, cell design retained as option, load tests, backups and restore drills | Database architect | CPU, connection, IO metrics |
| R-18 | Latency from Nigeria to chosen regions harms experience | Medium | Medium | P2 | Measure before choosing region, CDN caching, static rendering, lightweight pages | Technical lead | Real user metrics |
| R-19 | Platform outage affecting all tenant sites at once | High | Low | P2 | Staged deployments, instant rollback, cached serving, status page, runbooks | DevOps | Uptime checks |
| R-20 | Background job failures leave customers stuck (paid but not provisioned) | High | Medium | P1 | Idempotent jobs, retries, dead-letter queue, stuck-job alerts, reconciliation, operator tooling | Backend lead | Queue age |
| R-21 | Theme switching or version upgrades break content layout | Medium | Medium | P2 | Compatibility reports, fallbacks, content hash tests across theme pairs, staged rollouts | Frontend lead | Switch failures |
| R-22 | Host header and domain handling bugs serve the wrong tenant (domain reassignment, stale cache) | Critical | Low | P1 | Unique hostname constraint, remove hostnames on release, cache tags by site, host tests | Backend lead | Host tests |
| R-23 | Next.js or platform caching behaviour changes break assumptions | Medium | Medium | P3 | Version pinning, upgrade tests, isolate caching code | Frontend lead | Upgrade failures |
| R-24 | Email deliverability problems (enquiry notifications land in spam, provider reputation) | Medium | Medium | P2 | SPF, DKIM, DMARC, separate sending streams, monitoring bounces, optional WhatsApp-friendly alternatives, in-app inbox as the source of truth | Backend lead | Bounce and complaint rates |
| R-25 | Image pipeline cost or failure (processing backlog, transformation charges) | Medium | Medium | P2 | Fixed variants at upload, queue, size limits, monitoring | Backend lead | Queue lag |

### 2.4 Operations and delivery

| ID | Risk | Impact | Likelihood | Priority | Mitigation | Owner | Indicator |
|----|------|--------|------------|----------|-----------|-------|-----------|
| R-26 | Domain onboarding friction (DNS complexity, registrar issues) delays or stops publication | High | High | P1 | Wizard, operator-assisted path, preview URLs, registrar delegated access, support playbook, track time in awaiting domain | Operations lead | Awaiting-domain age |
| R-27 | Registrar integration unavailable or different from assumption (no API, `.ng` constraints, ownership model) | Medium | High | P1 | Manual workflow first, optional adapter capabilities, early registrar research, ownership statement | Product owner | Research outcome |
| R-28 | Domain expiry losses (customer or EDS misses renewal) | High | Medium | P1 | Multi-stage reminders to customer and EDS, expiry calendar, renewal quotes, grace and recovery process | Operations lead | Expiring list |
| R-29 | Human review becomes the bottleneck at volume or campaign surge | High | Medium | P1 | Risk-based review, automation, templates, queue SLAs, capacity planning, surge throttling of onboarding starts | Operations lead | SLA breaches |
| R-30 | Customers do not supply content or images, leaving sites stalled and unpublishable | High | High | P1 | Guided onboarding, placeholders with clear states, optional content service, reminders, reduced mandatory fields, publish-readiness rules | Product owner | Onboarding completion rate |
| R-31 | AI-generated content includes fabricated claims | High | Medium | P1 | Restricted prompts, claim scanner, customer approval gate, labelling, audit | Product owner | Review flags |
| R-32 | Support demand exceeds capacity, and unlimited-support expectations arise | Medium | High | P2 | Entitlements for support levels, self-service guides, templates, support entitlement text read from system (no promises in copy), ticketing | Support lead | Ticket volume |
| R-33 | Customers' misunderstanding of what is included (domain extension, hosting limits) causing disputes | Medium | Medium | P2 | Plain language included-items list on quotes, eligible extensions listed, terms, fair-use disclosure | Product owner | Complaints |

### 2.5 Product and strategy

| ID | Risk | Impact | Likelihood | Priority | Mitigation | Owner | Indicator |
|----|------|--------|------------|----------|-----------|-------|-----------|
| R-34 | Scope creep into a general-purpose public website builder | High | Medium | P1 | Product boundary in PRD, change control, design reviews against boundary | Product owner | Feature requests |
| R-35 | Theme quality or design capacity insufficient (18 themes, distinct identities, "not generic AI aesthetics") | High | Medium | P1 | Design lead, theme quality gate, phased catalogue, commissioned design if necessary, test with real owners | Design lead | Review outcomes |
| R-36 | 20,000-site target depends on acquisition and sales capacity that the platform alone cannot deliver | High | Medium | P1 | Parallel acquisition plan (Phase 10), partnership and referral programme, funnel metrics, avoid assuming marketing outcome | EDS leadership | Funnel data |
| R-37 | Low customer engagement after launch (sites go stale, no enquiries) causes churn and poor renewals | Medium | High | P2 | Lifecycle messaging, enquiry notifications, quick wins in the manager, optional SEO and content services | Product owner | Active editor rate |
| R-38 | Team capacity or skills gap for the architecture (RLS, payments, theme engine) | High | Medium | P2 | Phase gates, pairing and reviews, targeted external expertise for security and payments | Technical lead | Velocity, defects |
| R-39 | Key person dependency | Medium | Medium | P2 | Documentation, runbooks, shared ownership | Technical lead | Handover gaps |
| R-40 | Legal risk from terms gaps (domain ownership, content liability, refunds, hosting suspension) | High | Medium | P1 | Counsel review, plain language terms, beneficial control statement, takedown process | EDS leadership | Counsel feedback |

## 3. Top five risks to resolve first

1. **R-01 Cross-tenant exposure.** Resolved by building isolation tests in the first increments, not at the end.
2. **R-15 and R-09 Bandwidth and unit economics.** Resolved by early measurement and a dedicated cost review at the end of the pilot.
3. **R-26 and R-27 Domains and registrar uncertainty.** Resolved by registrar research and a documented manual workflow before Phase 4.
4. **R-30 Content readiness.** Resolved through onboarding design tested in Phase 3 usability sessions.
5. **R-06 and R-40 Legal and data protection.** Resolved by engaging counsel now, not after the build.

## 4. Review cadence

The register is reviewed at each approval gate, after each incident, and monthly during the pilot. New risks are recorded with an ID, and closed risks are retained with the closure reason.
