# 12. EDS Administration: Wireframe Descriptions

**Status:** Proposal for design review. **[Confirmed]** The administration environment is separate from the customer Website Manager and comprehensive. It lives on its own hostname (`admin.*`) with staff-only authentication.

**Users:** operators, support agents, administrators, super administrators. Desktop-first, keyboard-friendly, dense but readable. Mobile read-only views for urgent checks.

## 1. Shell, navigation and access model

```
+-----------------------------------------------------------------+
| EDS Admin   [Global search: business, domain, order, email]  [me]|
+------------+----------------------------------------------------+
| Operations |  (page content)                                    |
|  Queue     |                                                    |
|  Businesses|                                                    |
|  Websites  |                                                    |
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
| Production queue (act) | no | yes | yes | yes |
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

### 2.1 Operations: Production queue (home for operators)

```
Production queue          [Assigned to me] [All] [Breaching SLA] [Flagged]
Columns (kanban or table toggle):
 Payment verified | Onboarding | Generating | Auto QA failed | Human review |
 Awaiting customer | Awaiting domain | Ready to publish | Published today
Card: business, industry, theme, age in state, SLA timer, risk badge, assignee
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
| Actions | Suspend, reactivate, assign, view-as, request corrections |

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

Orders list with status, amounts, customer, payment state, date. Detail shows line items with **snapshots** exactly as sold, payment attempts, verification method and timestamps, entitlement grants produced, invoices and receipts, refunds, and an event timeline. Actions: re-verify payment with the gateway, re-send receipt, create refund request, assisted order creation for a customer (audited). A **Reconciliation** page lists payments pending longer than a threshold, mismatches (amount or currency), webhook failures, and orphan events.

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
| Funnel | Visitors, calculator, quotes, orders, payments, onboarding, publish |
| Production | Time in each state, QA pass rates, review rates, operator throughput |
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

Notification templates (with preview and versioning), reminder schedules, SLA configuration, suspension and grace policies, quote validity, integration status (Paystack, email provider, registrar adapter, hosting API) showing **configured/not configured** and last health check, never the secrets.

## 3. Cross-cutting behaviours

| Behaviour | Detail |
|-----------|--------|
| Prototype labelling | Any stubbed integration shows a prominent banner and a label in the integration status panel (for example "Manual registrar workflow"). |
| Audit | Every create, update, delete, publish, refund, impersonation writes an audit event. |
| Concurrency | Optimistic locking on pricing and theme edits to prevent overwrites. |
| Safe defaults | Destructive actions need typed confirmation. Bulk actions show counts before executing. |
| Performance | Server-side pagination, saved filters, indexes on all filter columns. |
| Accessibility | Keyboard navigation, focus management, screen reader labels on tables and dialogs. |

## 4. Open design questions

1. Should operators work in kanban or in a single prioritised list by default? (Recommendation: list default, kanban optional.)
2. What are the exact refund thresholds for two-person approval? (Business decision.)
3. Which reports are needed for launch day versus later? (Recommendation: production, revenue and funnel at pilot.)
