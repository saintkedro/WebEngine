# 18. Development Milestones and Dependencies

**Status:** Approved planning baseline. Phase 1 is complete and Phase 2 is approved (human review items open). Phase 3 is approved and **re-baselined by [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md)** (21 December 2026): it now delivers the workflow spine, provisioning and the client dashboard, and pulls work forward from Phases 4 and 5 (section 3). The ten phases are **[Confirmed]** from the master instruction. Durations are **not** estimated here: they depend on team size and composition, which are not known. Instead, each phase has scope, entry and exit criteria, dependencies and an approval gate, and effort sizing is expressed as relative size (S, M, L, XL) to support planning once the team is known.

## 1. Delivery rules (from the master instruction)

1. Phased development. For every major phase: review requirements, propose architecture, identify dependencies, implement in manageable increments, run automated tests, review security, verify user experience, document, present results, **request approval before the next major phase**.
2. No destructive changes to existing project files without explanation and approval. (The workspace is currently empty.)
3. No unnecessary dependencies.
4. No fake payment success, fake domain registration or fake hosting status without prototype labelling.
5. Secrets in environment variables, never in version control.

## 2. Dependency view

The roadmap order (1 to 10) is retained for approvals. Because several phases depend on shared foundations, **the data model and service interfaces for pricing, entitlements and themes are designed in Phase 1** even though their screens arrive later. This avoids rework and prevents hardcoded prices from entering earlier phases.

```mermaid
flowchart LR
  P1[Phase 1 Foundation]
  P2[Phase 2 Themes]
  P3[Phase 3 Workflow, provisioning and Website Manager]
  P4[Phase 4 Production engine]
  P5[Phase 5 Pricing engine]
  P6[Phase 6 Payments]
  P7[Phase 7 EDS Admin]
  P8[Phase 8 Infrastructure]
  P9[Phase 9 Pilot]
  P10[Phase 10 Launch]

  P1 --> P2
  P1 --> P3
  P1 --> P5
  P2 --> P3
  P2 --> P4
  P3 --> P4
  P5 --> P6
  P5 --> P4
  P6 --> P4
  P4 --> P9
  P3 --> P9
  P6 --> P9
  P7 --> P9
  P8 --> P9
  P9 --> P10
```

Notes on the dependency choices:

- **Production (4) needs payment verification (6) and the pricing engine (5)** for the real flow. Until then it runs in a clearly labelled prototype mode with manually marked orders (staff action, audited, banner shown).
- **The Website Manager (3) needs themes (2)** for preview and switching, and needs entitlements (designed in 1, enforced fully when 5 and 6 populate them).
- **Phase 7 (Admin)** begins earlier in thin slices (the production queue and pricing screens are needed by Phases 4 and 5). The full admin completes in Phase 7. Under ADR-0009 the first slices arrive in Phase 3: project queue and detail, leads, provisioning, image approval queue and email outbox.
- **ADR-0009 re-ordering:** the workflow spine and provisioning (originally Phase 4 scope) and proposals with custom lines and payment schedules (originally Phase 5 scope) are pulled into Phase 3, because every later feature hangs off projects. Phase numbers and gates are unchanged.
- **Phase 8 (Infrastructure)** work such as monitoring, backups and load testing starts in Phase 1 (foundations) and intensifies before the pilot.

## 3. Phase plans

Relative size: S (days to a couple of weeks for a small team), M, L, XL. These are for comparison only.

### Phase 1: Product architecture and foundation (size L)

| Aspect | Detail |
|--------|--------|
| Scope | Approve this documentation set. Then: monorepo scaffold, CI, Supabase projects (staging and production), migrations for identity, tenancy, audit, and the commercial catalogue **tables** (pricing, entitlements) with RLS, seed scripts, authentication, role model, design system tokens and primitives, isolation test harness, secret scanning, observability basics, environment configuration, contributor documentation |
| Entry | Written approval of docs 01 to 20 and resolution of the blocking decisions in doc 20 (section "Needed before Phase 1 code") |
| Exit | Staff and customer sign-in working, role checks enforced, isolation tests running in CI, design system storybook, pricing and entitlement schemas migrated with seed data entered through the service layer, no price literals in code (scan passes) |
| Dependencies | Supabase and Vercel accounts, domain control for `everydaydigital.ng`, design direction, repository hosting |
| Security review | Auth configuration, RLS coverage, secrets handling |
| Approval gate | Demo plus test report |

### Phase 2: Theme system (size XL)

| Aspect | Detail |
|--------|--------|
| Scope | Content model and section library, theme contract and registry, tenant renderer with hostname routing and preview, six industry blueprints, at least the first Essential themes (target at least one per industry in the first increment, then complete 18), theme catalogue UI, preview, compatibility reports, theme switching on draft, customisation panel, theme quality gate tooling |
| Entry | Phase 1 exit. Design leads assigned. Sample content per industry (must be realistic, **not** fabricated testimonials or claims; placeholders clearly marked) |
| Exit | Each launch theme passes the quality gate. Switch tests pass for all pairs within an industry. Performance budget met on throttled mobile profile |
| Dependencies | Image pipeline decision, font licensing, design capacity |
| Approval gate | Design review of each theme plus accessibility report |
| Status (21 Dec 2026) | Built (12 Essential themes, two per industry; see ADR-0007) and approved by the product owner. **Open:** design review of each theme, keyboard and screen-reader review, throttled-device performance run |

### Phase 3: Client delivery and Website Manager (size XL; re-baselined by ADR-0009)

| Aspect | Detail |
|--------|--------|
| Scope (original, retained) | Dashboard, business profile, page and section editing, media library with upload pipeline, catalogue management for each industry, landing page editor, enquiry intake and management with email notifications, draft and publish with snapshots, preview, publication history and restore, support request form, entitlements gating (limits) |
| Scope added by ADR-0009 | Workflow spine (projects, versioned templates, audited transitions, tasks, assignment, timeline, approvals, change requests, deliverables, handover checklist) with the `launch_package` and `custom_website` templates; provisioning and owner invitations; removal of public sign-up; dashboard modules by project type; website export (static bundle); public price endpoint and lead intake for the EDS website; proposals with custom lines and payment schedules; email outbox; interim image approval |
| Steps, in order | 1. ADR-0009 and documentation. 2. Workflow spine. 3. Provisioning (business, starter website, owner invitation; public sign-up removed). 4. Dashboard shell (modules, timeline, approvals). 5. Website Manager: editing, publishing (static bundle), restore and export. 6. Enquiries and email notifications. 7. Media library, catalogue and landing pages. 8. Proposals with custom lines and payment schedules. 9. Paystack payment links, once the EDS Paystack account is active (delivered with Phase 6) |
| Entry | Phases 1 and 2 (renderer and content model). Each step starts after the previous step is reviewed |
| Exit | A pilot customer persona, invited by EDS, can build and publish content end to end on a phone and download their website. A custom website project can run from lead to delivered through the engine. Cross-tenant tests pass. Upload abuse tests pass. Workflow transition tests prove illegal transitions are rejected in the database |
| Dependencies | Email provider account and domain authentication (Resend, D-30; outbox until then), storage policies, malware scanning decision (interim staff image approval until then, D-37), `service_role` key for invitations (step 3), EDS website owner for the price endpoint and lead form (D-49, D-50) |
| Approval gate | Review after each step; usability test with real small business owners at the end (recruit before this phase) |

### Phase 4: Website production engine (size XL)

| Aspect | Detail |
|--------|--------|
| Scope | Onboarding wizard, production job state machine, blueprint expansion and generation, automated quality checks, human review tooling, customer approval step, domain workflow (manual registrar workflow and DNS wizard with hosting API), publication workflow, notifications, optional AI drafting behind approval, operator queue. *ADR-0009: the state machine (now workflow templates), customer approval step, operator queue and starter-site generation at provisioning move to Phase 3; Phase 4 keeps full generation, automated quality checks, human review tooling, the domain workflow, AI drafting and the throughput rehearsal.* |
| Entry | Phases 2 and 3. Payment verification (Phase 6) for the real flow, prototype mode before |
| Exit | An operator can process a batch of test orders to published sites. QA checks catch seeded defects. Domain connection works for apex and www on real test domains |
| Dependencies | Hosting API token and project setup, registrar decision for manual workflow, content approval policy |
| Approval gate | Throughput rehearsal with a defined number of synthetic orders |

### Phase 5: Pricing and commercial engine (size L)

| Aspect | Detail |
|--------|--------|
| Scope | Pricing and Commercial Settings screens, product and price lifecycle, scheduling, promotions, discounts, taxes and fees configuration, add-on catalogue and entitlement grants, compatibility rules, calculator, quotations with validity, stale-price detection, audit and approvals, price-change notices data model. *ADR-0009: staff-prepared quotes with custom lines and per-quote payment schedules are pulled into Phase 3 step 8; offer availability windows (offer ended) are configured here. The calculator is a staff quote tool; the EDS website reads the advertised offer through the public price endpoint. There is no public calculator at launch.* |
| Entry | Phase 1 schema. Business decisions on tax display, quote validity and eligible domain extensions (doc 20) |
| Exit | The staff quote tool reproduces itemised quotes from admin-configured data. Property-based tests pass. No price constants in code. Flagship price change in admin reflected instantly in new quotes while existing order snapshots remain unchanged |
| Approval gate | Commercial review by EDS finance and product |

### Phase 6: Payments and subscriptions (size L)

| Aspect | Detail |
|--------|--------|
| Scope | Paystack integration (initialise, verify, webhooks, reconciliation), orders and snapshots, receipts and invoices, refunds workflow, entitlement activation and expiry, renewal quoting and payment (invoice-and-link approach first), dunning, manual bank transfer fallback with approvals, test-mode banners. *ADR-0009: payment links for staff-issued orders, deposits and milestone invoices; verified payment marks the project Funded and triggers provisioning* |
| Entry | Phase 5 quotes. Paystack business account and keys (test then live) |
| Exit | Staged tests for all failure scenarios in doc 15 section 11. Reconciliation verified with a simulated webhook loss |
| Dependencies | Paystack account activation (KYC lead time), legal and tax decisions for receipts |
| Approval gate | Payment security review and finance sign-off |

### Phase 7: EDS administration (size XL)

| Aspect | Detail |
|--------|--------|
| Scope | Full business and website management, theme administration, orders and payments console, domain management and expiry calendar, reports, support desk, staff and audit management, impersonation tooling |
| Entry | Slices exist from earlier phases. Reports need data from Phases 4 and 6 |
| Exit | All admin capabilities in FR-ADM covered with role tests |
| Approval gate | Operations walkthrough with EDS staff |

### Phase 8: Infrastructure and scalability (size L)

| Aspect | Detail |
|--------|--------|
| Scope | Load testing (public sites, publication bursts, webhook bursts), database tuning and partitions, caching strategy verification, image pipeline hardening, backups with restore drills, monitoring and alerting, status page, cost reporting from usage rollups, spend caps, security hardening and penetration test coordination |
| Entry | Features stable enough to test (late Phase 6 or 7) |
| Exit | Meets agreed performance and availability targets. Restore drill passed. Cost model updated with measured data |
| Approval gate | Operational readiness review |

### Phase 9: Testing and pilot launch (size L)

| Aspect | Detail |
|--------|--------|
| Scope | End-to-end test automation across all journeys and industries, independent security tests, performance tests, industry-specific test cases (menus, listings, rooms, admissions, services, product catalogues), pilot with a limited number of real businesses (number to be set by EDS), support readiness, feedback loops, operational review |
| Entry | Phases 1 to 8 complete to pilot standard. Legal documents ready |
| Exit | Pilot success criteria met (defined with EDS before start: for example publish rate, time to publish, defect rates, customer satisfaction). Known issues triaged |
| Approval gate | Go or no-go decision by EDS leadership |

### Phase 10: Commercial launch and expansion (size XL, continuing)

| Aspect | Detail |
|--------|--------|
| Scope | Public campaign (run from the EDS website, ADR-0009), acquisition channels, partnerships, referral programme (with entitlement grants and tracking), operations scaling, performance measurement against the 20,000 target, expansion to additional industries (new blueprints and themes through the existing framework) |
| Entry | Pilot go decision |
| Exit | Continuous. Quarterly reviews against targets |

## 4. Approval gates and artefacts

| Gate | Artefacts presented | Approver |
|------|---------------------|----------|
| G0: Planning | Docs 01 to 20 | EDS leadership |
| G1: Foundation | Working foundation, test reports, security notes | EDS product owner and technical lead |
| G2: Theme system | Theme catalogue, quality reports | Product owner, design lead |
| G3: Client delivery and Website Manager | Step reviews, workflow and export test reports, usability findings | Product owner |
| G4: Production engine | Throughput rehearsal report | Operations lead |
| G5: Pricing engine | Commercial scenario tests | Finance, product |
| G6: Payments | Payment test report | Finance, security |
| G7: Admin | Staff walkthrough | Operations |
| G8: Infrastructure | Load and restore reports | Technical lead |
| G9: Pilot | Pilot report | EDS leadership |
| G10: Launch | Readiness checklist | EDS leadership |

## 5. Team and capacity needs (not yet known)

The master instruction defines twelve specialist roles. Actual staffing is unknown. The plan assumes at least: a technical lead, two or more full-stack engineers, a designer for the design system and themes (themes are the largest design workload: 18 initial themes), QA capacity, a product owner with decision authority, and part-time security, DevOps, legal and finance input. **Open decision:** the team composition and whether themes are designed in-house or commissioned.

**[Confirmed, 21 Dec 2026]** EDS currently has one builder, and a team will follow. The workflow therefore assigns work by project owner and task, never by hardcoded person, and new staff roles are added only when a template needs one (ADR-0009, D-55).

## 6. Critical path and risks to schedule

1. Business decisions in doc 20 not made in time (domain extensions, refund policy, tax display).
2. Theme design capacity: 18 launch themes of acceptable quality is the largest content-style workload.
3. Registrar integration uncertainty (mitigated by the manual workflow).
4. Paystack account approval time.
5. Recruiting pilot businesses and real content.
6. Legal review lead times for terms and privacy documents.
7. Independent penetration test scheduling.

## 7. Immediate next steps after approval of the documentation

1. Resolve the "needed before Phase 1 code" decisions.
2. Create accounts (Supabase, Vercel, repository hosting, email provider test domain) owned by EDS, with MFA, and a secret management approach.
3. Phase 1 implementation plan with increments of one to two weeks, each ending in a demonstrable, tested change.
4. Recruit pilot candidates and design reviewers early, since they gate Phases 3 and 9.

### Current next steps (23 December 2026)

1. Steps 1 (ADR-0009) and 2 (workflow spine) are built. Step 3 (provisioning, migration 0011) is built and awaiting review; D-56 is decided (early provisioning allowed, audited).
2. To send invitation emails: add `SUPABASE_SERVICE_ROLE_KEY` to the server environment, disable sign-ups in the Supabase project, set the "Invite user" email template link to `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=invite`, and allow the app host's `/auth/callback` as a redirect URL (doc 10, Provisioning). Until then invitations are recorded, not sent.
3. Phase 3 step 4 (dashboard shell: modules, timeline, approvals) starts once step 3 is approved; decide D-57 before it.
4. Before steps 5 and 6: resolve D-52 (bundle serving and retention); create the EDS Resend account and verify the sending domain (until then the outbox is used).
5. Before the EDS website consumes the engine: resolve D-49, D-54 and D-58 (D-50 is answered: static HTML, CSS and JavaScript calling the engine from the browser).
6. Complete the Phase 2 human review items.
