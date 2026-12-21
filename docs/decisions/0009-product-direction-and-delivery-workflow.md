# ADR-0009: Product direction and delivery workflow baseline

**Status:** Accepted, 21 December 2026, by the product owner. This record is the product and
architecture baseline for the EDS Business Launch Engine. Where it conflicts with an earlier
document or recommendation, this record wins; section 16 lists what it supersedes.

## Context

The planning documents (docs 01 to 20) described one flagship offer sold through a self-service
journey: customers would discover the offer on a marketing site served by this application,
create an account, take a quote, pay, and then be onboarded. Production was modelled as a single
state machine specific to that offer.

While planning Phase 3, the product owner clarified how EDS actually operates:

- EDS is a web development company. The Business Launch Package is an affordable,
  **time-limited** offer; custom website and app work continues and is priced differently.
- The engine must serve EDS's regular website and app development work as well, so the
  **workflow** is the asset to establish, not only the offer.
- Businesses must still edit their own sites: **a working website and the Website Manager
  (owner's dashboard) are the deliverables**, for launch-package and custom clients alike.
- Clients are not locked in: they can take their website with them.
- EDS has one builder today and will grow a team.

The decisions below were proposed in conversation and approved by the product owner.

## Decisions

### 1. Product positioning

1. The engine has two roles:
   - EDS's **internal production and delivery system** for every client project, so sites are
     produced from blueprints, themes and structured content instead of from scratch;
   - the **client deliverable**: a working website plus the EDS Website Manager.
2. The Business Launch Package is **one offer in the catalogue**, with an availability window.
   It is not the product. Custom work is quoted separately through the same engine.
3. The product boundary in doc 01 still holds: this is not an unrestricted public website
   builder. EDS controls the framework, themes, infrastructure, integrations and offers.

### 2. Account access

1. **No public sign-up.** A business owner's account is created by **invitation** when EDS
   provisions the business (decision 8). Owners can invite their own staff where entitled
   (the existing `staff_accounts` add-on).
2. EDS staff accounts continue to be created by EDS, with MFA enforced (ADR-0004).
3. Sign-in methods remain as recommended in D-08 (email with password or magic link).
4. Implementation happens in Phase 3 step 3 (provisioning): the public sign-up route is removed
   and sign-ups are disabled in the Supabase project. **Until then the existing `/sign-up`
   route remains**; this record changes no code.

### 3. Offers and the public sales channel

1. The offer's sales page lives on the **EDS website**, not in this application.
2. The no-hardcoded-price rule extends to that page. The engine provides a **public, cached,
   read-only price endpoint** and the EDS website reads the price from it. Typing an amount
   into the EDS website would create a second source of truth and is not allowed.
   - The endpoint returns the advertised offer only: its price, **renewal and recurring prices**
     (disclosed up front, D-14), availability and the time the price was read. It does **not**
     list every catalogue item. Add-ons and custom work are quoted by staff. **Implemented
     (D-58):** a product has an `is_advertised` flag, and `public_price_list` returns a product
     only when it is active, advertised and has a currently effective published price.
     Add-ons can never be advertised (database check), only admin staff can change the flag,
     and each change is audited (`offer.advertise`, `offer.unadvertise`). Migration
     `20261221000900_advertised_offer.sql`. The endpoint must not expose more than the view.
   - If the call fails, the page shows "Contact us for the current price". It never falls
     back to a typed amount.
3. The EDS website is a static HTML, CSS and JavaScript site. It calls the engine from the
   browser, so the engine allows cross-origin requests from the EDS website origins only
   (`www.` and the bare domain). The origin check is not authentication; protection comes from
   rate limiting, a honeypot field and server-side validation (D-54).
4. The EDS website's "request a quote" form feeds **leads** into the engine. It can offer
   tick-boxes for what the visitor needs (for example online payments, booking, extra pages)
   without showing prices, so staff have what they need to quote.
5. **No public calculator or itemised price list at launch.** There is one flagship price;
   add-ons and custom work are quoted by staff, and listing items invites cherry-picking,
   line-by-line haggling and commitments on custom pricing. The pricing engine's calculator is
   a **staff quote tool** inside EDS Admin. Revisit only if the same pricing questions keep
   recurring in leads or staff response time becomes the bottleneck; even then prefer a small
   "starting from" or package builder with a few fixed choices, recorded as a new decision.
6. The theme catalogue and sample previews (Phase 2) remain on the engine as a **public
   showcase** the EDS website links to.
7. When an offer ends, its product leaves the public price list through the pricing engine
   (status and price windows), so the sales page can show "offer ended" without a code change.
   Existing orders, entitlements and renewals are honoured under the renewal price policy (D-14).

### 4. Workflow model: offers, workflow templates and projects

Three concepts are kept separate:

| Concept | What it is | Examples |
|---------|------------|----------|
| **Offer** (commercial product) | What is sold, its price rules and availability window. Lives in the pricing engine (doc 08) | Business Launch Package, hosting, care plan, custom quote lines |
| **Workflow template** | A **versioned, data-defined** set of states, allowed transitions, guards (for example "payment verified"), whether each step is human or automated, the required staff capability, the client-visible label and optional SLA | `launch_package`, `custom_website`; later `web_app`, `care_plan` |
| **Project** | One client engagement running one template version: tasks, milestones, deliverables, an accountable staff owner and a timeline | "Acme Ltd launch site", "Acme mobile app" |

1. Legal transitions are **enforced in the database** and every transition is audited with
   actor, reason and time, the same pattern used for price records and theme versions.
2. Every template shares one lifecycle spine: Lead, Qualified, Quoted, Accepted, Funded,
   Discovery or onboarding, In production, Internal review, Client approval, Handover,
   Delivered, Care, Closed. Templates refine the middle.
3. **Launch package template:** the 15 confirmed production steps (doc 10). Quote, acceptance
   and funding run from a verified payment; production is generated by the engine and staff
   review exceptions.
4. **Custom website template:** EDS's current process: discovery call, proposal, deposit,
   design, design approval, build, internal review, client review, launch, delivered, care.
   Change requests loop back from each approval.
5. The kernel stays small: projects, templates, transitions, tasks, milestones, deliverables,
   assignment and timeline. The engine does **not** become a general project management, CRM or
   accounting suite; deeper needs link out or integrate later.

### 5. Projects, clients and assignment

1. A `business` remains the client and tenant record. A business can have **several projects**
   over time. A website is **optional** on a business (bespoke-code and app clients may have none).
2. Every project has **one accountable staff owner**; tasks can be assigned to any staff member.
   This works for one builder now and a team later.
3. No new staff roles are added until a template needs one. The existing roles (support,
   operator, admin, super_admin) remain; additions are an additive change recorded when needed.

### 6. Approvals

1. Clients approve in the dashboard. Each approval records **who, when and exactly which
   version** (the preview checksum or the design link).
2. "Request changes" requires a comment.
3. If a client approves outside the dashboard (for example on WhatsApp), staff may record it
   only with a reason and attached evidence. It is marked **"recorded by staff"** and audited.
4. An approval can trigger the next milestone invoice in a payment schedule.

### 7. Payment gates and billing

1. **Funded gate:** production work starts only after a verified payment or deposit.
   Payments are verified on the server (doc 15); a browser success message never unlocks work.
2. Launch package: payment of the quoted total. Custom work: a **deposit plus milestones**,
   held per quote as a **payment schedule**. Amounts and percentages are data, never hardcoded.
3. Out-of-scope work is a **change request**: priced, approved by the client, then billed.
4. Until payments are built (Phase 6), staff may mark an order paid only in a clearly labelled
   **prototype mode** with an audit entry, as doc 18 already allows. It is never presented as a
   real payment.

### 8. Provisioning

1. Creating a project from a template **provisions** what the template needs: the business, a
   starter website from the industry blueprint and chosen theme, the owner invitation, and the
   order and entitlements.
2. After Phase 6 this runs automatically on verified payment. Before Phase 6 a staff member
   triggers it, under decision 7.4.
3. Because the starter website exists before the owner's first sign-in, the owner meets a
   working site, not an empty dashboard.

### 9. Client ownership, export and exit

1. **No repository per client.** EDS does not create or maintain a Git repository for each
   launch-package or engine-built client.
2. Each publication produces an immutable **static bundle**: pages, theme CSS, published media,
   sitemap, robots file and a manifest with a checksum. This bundle is the export artifact.
3. The owner downloads it from the Website Manager (**Export my website**). At handover, staff
   can send an **expiring download link**.
4. Export is a **right, not a paid feature**: never gated by an entitlement, available while the
   service is active and for **at least 90 days after a subscription lapses**, and on request
   after that.
5. The export **works without EDS**: no scripts, no EDS-hosted assets, system fonts. Forms
   default to **mailto and WhatsApp buttons**, with a documented form `action` the client can
   point at any form service.
6. Only the owner role can export. Each export is audited, download links are signed and
   expire, and tests scan every bundle for internal identifiers, tokens and unpublished content.
7. Domain ownership is unchanged (doc 14 section 1.5).
8. How live sites are served is **not** changed by this record: doc 02 (published snapshot,
   rendered and cached at the CDN) remains the design. Serving live traffic from the bundle is
   an option to evaluate (D-52).

### 10. Themes and custom websites

1. **Custom websites are built on the engine by default**, using a bespoke **Exclusive** theme
   (doc 07) and, where needed, new versioned section types. Such clients get the full Website
   Manager.
2. Independent code is used only when a project needs what the engine cannot provide (for
   example online checkout, member logins, complex integrations or app-like behaviour). The
   "engine or code" choice is recorded on the project at the proposal stage against a written
   checklist (contents: D-51).
3. The zero-client-JavaScript rule for themes (ADR-0007) stays. A small, reviewed script budget
   may be introduced only by a later ADR when a real project needs it.
4. **Theme licence in an export:** the client may keep using the theme's CSS and markup for that
   business's own website, **including after leaving EDS**. The licence is perpetual, not
   transferable to another business, and not resellable.

### 11. Client portals (dashboard modules)

| Project type | Built on the engine | Client dashboard |
|--------------|---------------------|------------------|
| Launch package | Yes (Essential or purchased themes) | Full Website Manager |
| Custom website on the engine | Yes (bespoke Exclusive theme) | Full Website Manager |
| Bespoke-code website or app | No | **Project portal**: timeline, approvals, change requests, deliverables, invoices, support |

1. The dashboard is a set of **modules** (Website, Project, Invoices, Support, and so on) shown
   by project type and entitlements. Every client sees their project timeline and approvals.
2. Bespoke code is delivered to the **client's own repository** at handover. The engine records
   deliverables (repository URL, staging URL, documents) as links; it does not generate or host
   that code.

### 12. Email

1. Transactional email is sent through an **`EmailSender` interface**, with **Resend** as the
   provider (D-30).
2. Until the EDS-owned Resend account and verified sending domain exist, messages are stored in
   a visible **outbox marked "not sent"**. Nothing is reported as sent when it was not.

### 13. Media

1. Uploads are limited to JPEG, PNG and WebP under a size limit, with file contents checked,
   and originals kept private.
2. Until a malware scanning tool is chosen (D-37), **an EDS staff member approves each image**
   before it can appear in a publication or an export. Approvals are audited.

### 14. Delivery order (re-baselined)

The ten phases and their gates (doc 18) are kept. Phase 3 is redefined to deliver, in order:

1. This record and the documentation updates.
2. Workflow spine: projects, versioned templates, audited transitions, tasks, assignment and
   timeline, with the launch package and custom website templates.
3. Provisioning: project creates business, starter website and owner invitation; public
   sign-up removed.
4. Dashboard shell: modules by project type, client timeline and approvals.
5. Website Manager: editing, publishing (static bundle), restore and export.
6. Enquiries and email notifications.
7. Media library, catalogue and landing pages.
8. Proposals with custom line items and payment schedules (pulled forward from Phase 5).
9. Paystack payment links, once the EDS Paystack account is active (Phase 6).

Phase 2 was approved by the product owner on 21 December 2026. Its human review items (design
review of each theme, keyboard and screen-reader review, throttled-device performance run)
remain open and are tracked in doc 18.

### 15. What does not change

Every non-negotiable rule stays: prices only in the pricing engine; payments verified on the
server; entitlements enforced on the server; tenant isolation at database and application level;
themes change presentation only; nothing invented and prototypes labelled; secrets only in
environment variables. Custom domains first (FR-DOM-07), the preview design (D-34), shared
multi-tenant hosting (FR-DOM-06) and the definition of a published website (D-05) are unchanged.

### 16. Superseded or amended

| Earlier statement | Where | Now |
|-------------------|-------|-----|
| "Customers sign up, buy a package" | Doc 01 section 1 | Owners are invited when EDS provisions the business (decision 2) |
| Production starts with customer registration and package selection | Doc 01 FR-PRD, doc 10 | Steps run inside the launch package template; "registration" is accepting the invitation |
| Marketing, calculator and checkout entry served on `everydaydigital.ng` by this app | Doc 02 section 4, doc 05 section 3, ADR-0005 | The EDS website hosts sales; the engine serves a public showcase, the price endpoint and lead intake. No public calculator at launch (decision 3) |
| Public "pricing calculator" and anonymous quotes (`createQuote` for visitors) | Docs 01, 08, 09 | The calculator is a staff quote tool; there are no public quotes |
| Production job as the unit of work | Docs 02, 05, 10, 12 | Project running a versioned workflow template (decision 4) |
| D-16 recommendation: Premium theme "perpetual for the business while it has active hosting" | Doc 20 | Perpetual for the business's own site, including after leaving (decision 10.4) |
| Static export per customer only as a possible optimisation | Doc 14 section 2.1 | Every publication produces a static bundle for export; live serving unchanged (decision 9) |
| Phase 3 scope | Doc 18 | Re-baselined order (decision 14) |
| "Marketing" surface role | ADR-0005 | Engine public showcase; routing mechanism unchanged |
| D-08 (customer sign-in) | Doc 20 | Partly decided: invitation-only owner accounts; sign-in method recommendation stands |
| D-17 (hosting terms) | Doc 20 | Partly decided: export available at least 90 days after a lapse |
| D-30 (email provider) | Doc 20 | Decided: Resend behind `EmailSender`, outbox until the account exists |
| D-37 (malware scanning) | Doc 20 | Interim policy: staff approve each image until a tool is chosen |

## Consequences

- The schema gains projects, workflow templates and their transitions, tasks, approvals and
  deliverables in Phase 3 step 2. Doc 04 (`production_jobs` and related tables) is revised in
  that step, together with the migration.
- The Website Manager gains a project timeline, approvals and an export action; EDS Admin gains
  projects, provisioning, leads, an image approval queue and the email outbox.
- The EDS website becomes a consumer of two engine endpoints (price, leads), which need a
  stable contract, caching and abuse protection.
- One delivery workflow serves the offer and EDS's custom work, so the engine remains useful
  after the launch offer ends.
- Open questions raised by this record are tracked in doc 20 (D-49 to D-58) and need product
  owner approval before the step that depends on them.
