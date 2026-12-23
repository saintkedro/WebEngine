# 12. EDS Administration: Wireframe Descriptions

**Status:** Proposal for design review. **[Confirmed]** The administration environment is separate from the customer Website Manager and comprehensive. It lives on its own hostname (`admin.*`) with staff-only authentication.

**Users:** operators, support agents, administrators, super administrators. Desktop-first, keyboard-friendly, dense but readable. Mobile read-only views for urgent checks.

**Amended by [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md) (21 December 2026):** EDS Admin is where all client work starts, because there is no public sign-up or checkout. The production queue becomes a **project queue** across workflow templates, and new screens cover **leads**, **project creation and provisioning**, **project detail** (owner, tasks, approvals, change requests, deliverables, handover checklist), the **image approval queue** and the **email outbox** (sections 2.17 to 2.21). EDS has one builder today; the role matrix below stays as is, and new roles are added only when a template needs one (D-55).

## 1. Shell, navigation and access model

```
+-----------------------------------------------------------------+
| EDS Admin   [Global search: business, domain, order, email]  [me]|
+------------+----------------------------------------------------+
| Operations |  (page content)                                    |
|  Leads     |                                                    |
|  Projects  |  (queue, was Production queue)                     |
|  Approvals |  (images; client approvals recorded by staff)      |
|  Businesses|                                                    |
|  Websites  |                                                    |
|  Outbox    |  (email not yet sent)                              |
| Commercial |                                                    |
|  Pricing & Commercial Settings                                  |
|  Orders / Payments / Refunds                                    |
| Catalogue  |                                                    |
|  Themes / Add-ons / Industries                                  |
| Infrastructure                                                  |
|  Domains / Hosting                                              |
| Insights   |                                                    |
|  Reports                                                        |
| Support    |                                                    |
| Access     |  Staff, roles, audit log                           |
+------------+----------------------------------------------------+
```

Navigation items are shown by role, but **each action is authorised on the server**.

| Area | support | operator | admin | super_admin |
|------|:-------:|:--------:|:-----:|:-----------:|
| Businesses and websites (view) | yes | yes | yes | yes |
| Production queue (act); under ADR-0009 the project queue and assigned tasks | no | yes | yes | yes |
| Leads, quotes, create project and provision business (ADR-0009) **[Proposal]** | no | yes | yes | yes |
| Record client approval on the client's behalf (reason and evidence, ADR-0009) **[Proposal]** | no | yes | yes | yes |
| Approve images for publication (interim, ADR-0009) **[Proposal]** | no | yes | yes | yes |
| Mark order paid in prototype mode (before Phase 6, labelled, ADR-0009) **[Proposal]** | no | no | yes | yes |

The four ADR-0009 rows are proposed role assignments, confirmed with Phase 3 step 2 (D-55).
| Publish or unpublish website | no | yes | yes | yes |
| Suspend or reactivate | no | no | yes | yes |
| Theme administration | no | no | yes | yes |
| Pricing drafts | no | no | yes | yes |
| Pricing approval and publish | no | no | no | yes (or admin if four-eyes disabled) |
| Orders and refunds (view) | limited | no | yes | yes |
| Issue refunds | no | no | request | approve |
| Domains (view and act) | view | act | act | act |
| Reports (financial) | no | no | yes | yes |
| Staff and role management | no | no | no | yes |
| Impersonation (view-as) | read-only | no | read-only, edit with reason | yes with audit |

Global rules: sticky **breadcrumb** with business context, **audit** indicator whenever viewing customer data, all lists are server-side paginated with saved filters and CSV export (export itself is audited).

## 2. Screens

### 2.1 Operations: Project queue (home for operators; was Production queue)

*Amended by ADR-0009:* the queue lists projects across workflow templates instead of production jobs. The launch package columns below remain; other templates show their own stages, and a template filter switches between them.

```
Project queue   Template [Launch package v]  [Assigned to me] [All] [Breaching SLA] [Flagged]
Columns (kanban or table toggle), launch package template:
 Payment verified | Onboarding | Generating | Auto QA failed | Human review |
 Awaiting customer | Awaiting domain | Ready to publish | Published today
Card: business, template, industry, theme, age in stage, SLA timer, risk badge,
      accountable owner, assignee of the current task
Bulk actions: assign, request info (template), retry job, publish ready
Right panel on select: timeline, QA results, customer contact, quick actions
```

Includes **dead-letter** tab for failed jobs with error, retry and "needs developer" tag.

### 2.2 Operations: Review task

Side-by-side layout: left = checklist and QA report, centre = site preview with device toggle and section highlight for flagged items, right = customer details, AI text diff, claim flags. Actions: **Approve**, **Request changes** (templated message editor), **Edit allowed fields**, **Escalate**. Keyboard shortcuts for speed.

### 2.3 Businesses: list and profile

List: search (name, email, phone, domain, order number), filters (industry, status, theme, publication state, plan, renewal due, domain expiring, assigned staff, created date), columns configurable, bulk assign.

Profile tabs:

| Tab | Content |
|-----|---------|
| Overview | Status, owner contact, industry, plan, key dates, health flags (payment failed, domain error, site unpublished) |
| Website | Status, theme, preview, page and landing counts, history of publications with restore |
| Content | Read-only view (or edit via impersonation) |
| Orders and payments | Orders with snapshots, payments, receipts, refunds |
| Entitlements | Active, expired and revoked with source and manual grant option |
| Domains and hosting | Domain records, DNS and SSL status, hosting status and renewal |
| Enquiries | Count and recent (details restricted by role) |
| Support | Tickets and notes |
| Activity | Audit log filtered to this business |
| Projects | All projects for this business with template, stage and accountable owner (ADR-0009) |
| Actions | Suspend, reactivate, assign, view-as, request corrections, resend owner invitation, issue website export link (ADR-0009) |

Suspend and reactivate require a reason and follow the policy engine (policy details open). Customer is notified by template.

### 2.4 Websites list

All websites with status, theme and version, publication date, domain status, last deployment result, error counters. Filters for "failing deployments", "stale themes", "unpublished with active hosting". Row actions: preview, publish, unpublish, change theme (with compatibility report), request correction, open history. Bulk theme version rollout tool with staged batches and rollback.

### 2.5 Website history

Timeline of publications with actor, checksum, theme version and diff summary. Compare any two. **Restore** a previous publication (audited).

### 2.6 Commercial: Pricing and Commercial Settings

**[Confirmed]** name of the section.

```
Pricing & Commercial Settings
Tabs: Products | Prices | Promotions and discounts | Taxes and fees |
      Scheduled changes | Approvals | Currencies | Audit
Products tab
  Filter by category (16), status (draft, active, inactive, archived)
  [ + New product ]
  Row: name, SKU, category, status, current price summary, grants summary
Product detail
  Definition: name, description, category, quantity limits, unit label, status
  Entitlement grants: feature, value, add/set
  Compatibility rules
  Included items (bundles)
  Price history table with versions
  [ New price version ]
Price editor
  Currency, model (flat, per unit, tiered, volume, usage), amount or tiers,
  billing interval, renewal amount, tax rule, effective from, expiry,
  promotional toggle with window
  Impact preview: calculator preview, active quotes affected, subscriptions affected
  [Save draft] [Submit for approval] [Schedule]
Approvals tab
  Pending list with diff (old vs new), requester, comment; Approve or Reject
```

Safety UX: confirmation phrase for the flagship package price, warnings for large percentage moves, difference to previous price shown in naira and percent. Nothing is typed with an unformatted number: the field uses the `Money` input.

### 2.7 Commercial: Orders and payments

Orders list with status, amounts, customer, payment state, date. Detail shows line items with **snapshots** exactly as sold, payment attempts, verification method and timestamps, entitlement grants produced, invoices and receipts, refunds, and an event timeline. Actions: re-verify payment with the gateway, re-send receipt, create refund request, assisted order creation for a customer (audited). Under ADR-0009 staff-created orders are the normal path: staff create the quote (catalogue lines, custom lines, payment schedule) and send the client a payment link for the order (details D-53). Before Phase 6, **Mark paid (prototype)** is available to the roles in section 1, requires a reason, writes an audit event and shows a permanent "Prototype: not a verified payment" label on the order. A **Reconciliation** page lists payments pending longer than a threshold, mismatches (amount or currency), webhook failures, and orphan events.

### 2.8 Commercial: Refunds

Queue of requests with reason, amount, effect on entitlements. Two-person approval for refunds above a configurable threshold. Shows what the gateway supports for that payment channel. Status tracked through completion.

### 2.9 Catalogue: Themes

List with preview, industry, tier, version, status, purchases, price (from pricing engine), usage count (websites using it). Detail: manifest viewer (read only, from released package), catalogue fields (name, description, industry, preview images, tier), pricing link to commercial product, versions table (publish, unpublish, retire, rollout status), compatibility matrix against other themes, purchase list. Release workflow: **Draft, Review, Published, Unpublished, Retired**.

### 2.10 Catalogue: Add-ons and industries

Add-ons use the product editor filtered to add-on categories with a feature-definition manager. Industries: blueprints, default page sets, enquiry types, allowed sections (changes versioned and reviewed because they affect production).

### 2.11 Infrastructure: Domains

```
Domains   [Expiring 30 days] [Errors] [Awaiting registration] [All]
Columns: hostname, business, status, registrar, registered, expires,
         auto-renew, renewal cost, SSL, DNS check result, last checked
Detail: registrant (customer details), ownership model, DNS instructions
        and observed records, event log, connection errors, renewal notices sent,
        actions: re-check DNS, resend instructions, mark registered (manual
        workflow with registrar reference), start renewal quote, export
        transfer information (authorisation code workflow per registrar)
Calendar view of expiries
```

### 2.12 Infrastructure: Hosting and deployments

Health of the shared platform: recent deployments, error rates, cache hit ratios, slow pages, tenant domains failing SSL, background job queue health, storage usage per tenant (top consumers), egress trends, limit proximity (database size, connections). Alerts configuration. Outage banner management (publish a status message to customers).

### 2.13 Insights: Reports

| Report | Content |
|--------|---------|
| Business overview | Registered businesses, paying customers, published websites against the 20,000 target, trend |
| Revenue | By product category, package vs add-ons vs themes vs renewals, refunds, net (uses order snapshots) |
| Funnel | Leads, quotes, orders, payments, invitations accepted, onboarding, publish (offer page visits are measured on the EDS website, ADR-0009) |
| Production | Time in each template stage, QA pass rates, review rates, operator throughput, SLA breaches by template |
| Acquisition | Source, campaign, referral (when tracked with consent) |
| Websites | Traffic (privacy-conscious), enquiries, conversion rates by industry and theme |
| Renewals | Upcoming, success rate, churn reasons |
| Support | Volume, response times, categories |
| Infrastructure | Database size, storage, egress, email volume, job counts, estimated cost per tenant |

Filters by date range and industry, scheduled email delivery of selected reports, CSV export (audited).

### 2.14 Support

Ticket inbox with filters, assignment, SLA timers, canned replies, internal notes, customer context sidebar (plan, site state, recent orders and errors), link to view-as session.

### 2.15 Access: Staff, roles and audit

Staff directory with roles, MFA status, last sign-in, deactivate. Invitation flow. **Audit log** explorer with filters (actor, business, action, date, entity), diff view for price and theme changes, export. Impersonation sessions list.

### 2.16 Settings

Notification templates (with preview and versioning), reminder schedules, SLA configuration, suspension and grace policies, quote validity, integration status (Paystack, email provider, registrar adapter, hosting API) showing **configured/not configured** and last health check, never the secrets. Workflow templates are viewed here (versions, stages, client-visible labels, SLAs); changes create a new template version and are audited (ADR-0009).

### 2.17 Operations: Leads (ADR-0009)

List of quote requests from the EDS website and leads entered by staff: name, business, industry, contact, source, received time, response SLA. Actions: qualify, mark as spam, convert to quote, close with reason. Lead intake is rate-limited and origin-checked (D-54).

### 2.18 Operations: Create project and provision (ADR-0009)

```
New project
 Template      [Launch package v]  (version shown)
 Business      [existing v] or [new: name, industry, owner email]
 Accountable owner [staff v]
 Quote / order [link]          Payment status: verified | prototype (labelled)
 Starter site  blueprint <industry>, theme [ v ]
 [Create project]  -> provisions business, starter website, owner invitation
```

Provisioning runs automatically on verified payment after Phase 6; before that a staff member triggers it. The result screen lists what was created and whether the invitation email was sent or is waiting in the outbox.

*Implemented in Phase 3 step 3 (`/projects`, `/projects/new`, `/projects/[id]` on the admin host):* the accountable owner is the operator creating the project; the industry is chosen first, then the business details, an Essential theme and palette (with a link to its public preview), and "Provision now". Quote and order links arrive with step 8. Provisioning before funding is allowed and marked early (D-56). The project page shows the business, the starter website (with a draft preview link), the owner invitation (recorded, sent, accepted, replaced or expired, with the last delivery result), open tasks and the timeline; it offers to provision a project that has no business yet, to create a missing starter website, to send or resend the invitation, and to replace it with a corrected address and a reason. Until the email outbox exists (step 6), "sent" means Supabase Auth accepted the invitation email; without the service role key the page says the invitation is recorded, not sent.

### 2.19 Operations: Project detail (ADR-0009)

Header: business, template and version, stage (internal and client-visible label), accountable owner, SLA. Tabs: **Timeline** (every transition with actor and reason), **Tasks** (assignee, due, status), **Approvals** (who, when, version; "Record approval on client's behalf" requires a reason and an evidence attachment and is shown as "Recorded by EDS staff"), **Change requests** (price, status, client acceptance), **Deliverables** (links, files, export), **Invoices** (payment schedule and milestones), **Handover checklist** (deliverables, export available, domain status, client sign-off). For custom projects the "engine or code" decision and checklist answers are recorded on the proposal stage (D-51).

### 2.20 Operations: Image approval queue (interim, ADR-0009)

Until a malware scanning tool is chosen (D-37): thumbnails of newly uploaded images with business, uploader, file type, size and dimensions. Actions: **Approve** or **Reject with reason** (the customer sees the reason). Unapproved images cannot appear in a publication or an export. Every decision is audited.

### 2.21 Operations: Email outbox (ADR-0009)

Every transactional email with recipient, template, related business or project, created time and status. Until the EDS Resend account and verified domain exist, status is **Not sent** and a banner says so; nothing is reported as delivered.

## 3. Cross-cutting behaviours

| Behaviour | Detail |
|-----------|--------|
| Prototype labelling | Any stubbed integration shows a prominent banner and a label in the integration status panel (for example "Manual registrar workflow"). This includes prototype "mark paid" orders and the email outbox (ADR-0009). |
| Audit | Every create, update, delete, publish, refund, impersonation writes an audit event. |
| Concurrency | Optimistic locking on pricing and theme edits to prevent overwrites. |
| Safe defaults | Destructive actions need typed confirmation. Bulk actions show counts before executing. |
| Performance | Server-side pagination, saved filters, indexes on all filter columns. |
| Accessibility | Keyboard navigation, focus management, screen reader labels on tables and dialogs. |

## 4. Open design questions

1. Should operators work in kanban or in a single prioritised list by default? (Recommendation: list default, kanban optional.)
2. What are the exact refund thresholds for two-person approval? (Business decision.)
3. Which reports are needed for launch day versus later? (Recommendation: production, revenue and funnel at pilot.)
