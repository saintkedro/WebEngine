# 04. Core Database Schema Proposal

**Status:** Proposal for review. Nothing here has been migrated. SQL appears only to make intent precise. The first migration is written in Phase 1 implementation after approval.

Companion documents: [03-database-erd.md](03-database-erd.md), [06-tenant-isolation.md](06-tenant-isolation.md), [08-pricing-engine.md](08-pricing-engine.md).

## 1. Conventions

| Topic | Rule |
|-------|------|
| Schemas | `public` for application tables exposed through RLS. `private` for helper functions and tables never exposed to the API (for example webhook secrets metadata). `audit` for append-only audit data. |
| IDs | `uuid primary key default gen_random_uuid()`. |
| Tenant key | `business_id uuid not null references businesses(id)` on every tenant-owned table. |
| Money | `bigint` minor units plus `currency char(3)`. Check constraints require amounts to be non-negative unless the column is explicitly a credit or discount. |
| Enums | Implemented as Postgres enum types for stable sets, and as lookup tables for sets that administrators edit (industries, feature definitions). |
| Soft delete | `deleted_at timestamptz` for customer-deletable content (products, media, enquiries are retained per policy). Orders, payments, audit data are never deleted. |
| JSON | `jsonb` for section content, theme settings and snapshots. Always validated against Zod schemas in the application and, where practical, with `jsonb_typeof` check constraints. |
| Naming | `snake_case`, plural table names. |

## 2. Enumerations

```sql
create type business_status       as enum ('prospect','active','suspended','closed');
create type membership_role       as enum ('owner','editor','viewer');
create type staff_role            as enum ('support','operator','admin','super_admin');
create type website_status        as enum ('draft','in_production','awaiting_domain','published','unpublished','suspended');
create type page_kind             as enum ('standard','landing','legal');
create type content_status        as enum ('draft','in_review','approved');
create type theme_tier            as enum ('essential','premium','exclusive');
create type theme_status          as enum ('draft','published','unpublished','retired');
create type product_category      as enum (
  'core_package','premium_theme','additional_page','additional_landing_page',
  'payment_integration','booking_system','online_ordering','catalogue_enhancement',
  'business_email','hosting','domain_registration','domain_renewal',
  'maintenance','professional_service','integration','future_product');
create type pricing_model         as enum ('flat','per_unit','tiered','volume','usage_based');
create type billing_interval      as enum ('one_time','monthly','quarterly','biannual','annual');
create type publication_state     as enum ('draft','pending_approval','published','archived');
create type quote_status          as enum ('open','accepted','expired','superseded','cancelled');
create type order_status          as enum ('pending_payment','paid','provisioning','fulfilled','partially_refunded','refunded','cancelled','failed');
create type payment_status        as enum ('initiated','pending','succeeded','failed','abandoned','reversed');
create type entitlement_status    as enum ('active','expired','revoked','suspended');
create type subscription_status   as enum ('active','past_due','cancelled','expired','awaiting_consent');
create type production_state      as enum (
  'registered','package_selected','payment_pending','payment_verified',
  'onboarding_in_progress','content_submitted','theme_selected',
  'generation_queued','generated','auto_qa','human_review','changes_requested',
  'awaiting_customer_approval','awaiting_domain','domain_verified','published','handover_complete','cancelled');
create type enquiry_status        as enum ('new','contacted','completed','spam','archived');
create type domain_status         as enum ('requested','registration_pending','registered','dns_pending','verifying','active','error','expiring','expired','transferred_out');
create type domain_ownership      as enum ('customer_registrant','eds_registered_for_customer','customer_supplied');
create type ticket_status         as enum ('open','assigned','waiting_customer','resolved','closed');
```

Lookup tables (administrator-editable): `industries`, `feature_definitions`, `support_categories`.

## 3. Identity, tenancy and access

### `businesses`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | Tenant key. |
| legal_name | text | As supplied by the customer, not invented. |
| display_name | text not null | Shown on the site. |
| slug | citext unique | Platform identifier used for preview URLs. |
| industry_id | uuid FK industries | Drives page structure. |
| status | business_status | Suspension policy hook. |
| contact_email, contact_phone, whatsapp_number | text | Validated formats. |
| country, state_region, city, address_line | text | |
| settings | jsonb | Opening hours, social links, preferences (schema validated). |
| onboarding_completed_at | timestamptz | |
| created_at, updated_at | timestamptz | |

Indexes: unique `slug`; btree `status`; btree `industry_id`; trigram on `display_name` for admin search.

### `business_memberships`

| Column | Type | Notes |
|--------|------|-------|
| business_id | uuid FK | |
| user_id | uuid FK auth.users | |
| role | membership_role | `owner` has billing authority. |
| invited_by, accepted_at | | |

PK `(business_id, user_id)`. Index `(user_id)` for the RLS lookup. Constraint: exactly one active owner per business (partial unique index where role = 'owner').

### `business_invitations` (implemented, migration 0011, ADR-0009)

Owner invitations created at provisioning. There is no public sign-up and no self-service business creation: `private.create_business_for_current_user` was dropped in migration 0011.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| business_id | uuid FK businesses | Cascade on business deletion. |
| project_id | uuid FK projects, nullable | The project that provisioned the business, for the timeline. |
| email | citext | Lower-cased; format checked. |
| role | membership_role | `owner` only for now (check constraint). Owner-invited team members (`staff_accounts` add-on) extend this later. |
| status | invitation_status | `recorded` (saved, no email confirmed sent), `sent` (Supabase Auth accepted the invitation email), `accepted`, `revoked` (replaced, with a reason). Expiry is shown from `expires_at`, not stored as a status. |
| send_count, last_sent_at, last_delivery_outcome, last_delivery_detail | | Outcome is `sent`, `existing_account` (the address already has an account and is connected at next sign-in) or `failed`, with a short non-secret reason. |
| expires_at | timestamptz | 14 days; extended by a successful send. |
| accepted_at, accepted_by, revoked_at, revoke_reason, created_by | | |

At most one open (`recorded` or `sent`) owner invitation per business (partial unique index). Staff read; nobody writes directly. No token is stored: the secret is the Supabase Auth invitation link, and acceptance matches the signed-in user's **confirmed** email address from `auth.users`, never a parameter or an unverified claim.

Functions (definer, `search_path` pinned, audited):

| Function | Who | What |
|----------|-----|------|
| `provision_business(project, display_name, slug, industry, owner_email, contact fields...)` | Staff, operator and above | Creates the business (status `prospect`, no members), links it to the project once, records a `business_provisioned` event (payload `early` when the project is not funded, D-56) and the owner invitation. |
| `record_invitation_delivery(invitation, outcome, detail)` | Staff, operator and above | Records what Supabase Auth did with the invitation email; a send adds an `invitation_sent` event. |
| `reissue_owner_invitation(business, email, reason)` | Staff, operator and above | Revokes the open invitation and records a new one, until an owner has joined. |
| `accept_my_invitations()` | Any signed-in user | Accepts every open, unexpired invitation for the caller's confirmed email: creates the accepted owner membership and a client-visible `owner_joined` event. |

The starter website is created by the server as the service role after checking that the requester is active staff (operator or above), with the theme and palette staff chose (`createStarterWebsite` in `@eds/domain-content`). Every section starts unapproved, as on every other path.

### `staff_profiles`

`user_id uuid PK FK auth.users`, `role staff_role`, `display_name`, `active boolean`, `mfa_required boolean default true`, `created_by`. Staff are never inserted by client-facing code. Staff role is **not** stored only in the JWT; policies join this table.

### `impersonation_sessions`

`id`, `staff_user_id`, `business_id`, `reason text not null`, `started_at`, `expires_at`, `ended_at`, `scope ('read_only','edit')`. A view-as session is time-bound (default 30 minutes) and every action during it is written to `audit_events` with the session id.

### `audit.audit_events` (append-only)

`id bigint identity`, `occurred_at`, `actor_user_id`, `actor_type ('customer','staff','system')`, `business_id nullable`, `action text` (for example `price.publish`, `website.publish`, `refund.issue`), `entity_type`, `entity_id`, `before jsonb`, `after jsonb`, `ip inet`, `request_id`, `impersonation_session_id`. Insert-only, no update or delete grants. Partitioned monthly.

## 4. Website content

### `industries`

`id`, `key text unique` (`retail_fashion`, `restaurants_food`, `real_estate`, `professional_services`, `schools_education`, `hotels_hospitality`), `name`, `default_page_blueprint jsonb`, `active`.

### `websites`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| business_id | uuid FK unique | One website per business at launch. |
| status | website_status | |
| theme_version_id | uuid FK | Draft theme (used for preview and editing). |
| active_publication_id | uuid FK nullable | Points at the live snapshot. |
| brand_settings | jsonb | Logo media id, colour tokens, font choice, validated against the pinned theme's allowed options. |
| seo_settings | jsonb | Site title, default description, social image. |
| display_settings | jsonb | Section visibility and ordering within theme options. |
| created_at, updated_at | | |

### `website_pages`

`id`, `website_id`, `business_id`, `kind page_kind`, `slug`, `title`, `blueprint_key` (which industry blueprint slot it fills), `sort_order`, `nav_visible`, `seo_title`, `seo_description`, `content_status`. Unique `(website_id, slug)`. A check ensures at most one `landing` page per landing entitlement slot (enforced in application with entitlement count, and by a trigger as a safety net).

### `page_sections`

`id`, `page_id`, `website_id`, `business_id`, `section_type text` (for example `hero`, `rich_text`, `gallery`, `menu_list`, `property_list`, `team`, `testimonials`, `cta`, `contact`), `variant text nullable`, `sort_order`, `visible boolean`, `content jsonb`, `variant_history jsonb` (previous variants, used to restore a section when a customer switches back after a theme fallback), `ai_generated boolean default false`, `customer_approved_at timestamptz nullable`. `content` is validated against the section type schema from `packages/content-model`. **No theme-specific fields appear here.** This separation is what makes theme switching safe.

### `catalog_categories` and `catalog_items`

`catalog_items` is a polymorphic business catalogue so six industries share one core:

`id`, `website_id`, `business_id`, `category_id`, `item_type` (`product`, `service`, `menu_item`, `property`, `room`, `programme`, `team_member`), `name`, `slug`, `summary`, `description`, `price_minor bigint nullable`, `price_currency char(3) nullable`, `price_display_text text nullable`, `availability` (`available`, `unavailable`, `by_request`), `attributes jsonb` (industry-specific fields such as bedrooms, allergens, class level), `primary_media_id`, `sort_order`, `featured boolean`, `deleted_at`.

These are **customer-displayed prices** for the customer's own products. They are unrelated to EDS commercial prices, and the lint rule for commercial currency literals does not apply to them. Naming makes this clear: customer catalogue amounts use `price_minor` in `catalog_items`, EDS prices only exist in `price_records`.

### `media_assets`

`id`, `website_id`, `business_id`, `storage_path` (always `business/{business_id}/...`), `original_filename`, `mime_type`, `byte_size`, `width`, `height`, `sha256`, `alt_text`, `variants jsonb` (generated sizes and formats), `scan_status ('pending','clean','rejected')`, `uploaded_by`, `deleted_at`. Unique `(business_id, sha256)` to avoid duplicate storage.

### `publications` and `publication_pages`

`publications`: `id`, `website_id`, `business_id`, `version_number int`, `theme_version_id`, `brand_settings jsonb`, `catalog_snapshot jsonb` (or reference rows), `state publication_state`, `published_by`, `published_at`, `approved_by` (when review required), `checksum`. Unique `(website_id, version_number)`.

`publication_pages`: `publication_id`, `page_id`, `slug`, `title`, `seo jsonb`, `sections jsonb` (resolved section array). Immutable once state is `published`.

### `enquiries` and `enquiry_events`

`enquiries`: `id`, `website_id`, `business_id`, `source_page_slug`, `enquiry_type` (`contact`, `product`, `property`, `reservation`, `room_booking`, `admission`, `consultation`), `status enquiry_status default 'new'`, `visitor_name`, `visitor_email`, `visitor_phone`, `message`, `payload jsonb`, `consent_given_at`, `consent_text_version`, `ip_hash` (salted hash, not raw IP), `user_agent_hash`, `spam_score`, `created_at`. Index `(business_id, status, created_at desc)`. Retention job per policy.

## 5. Themes

### `themes`

`id`, `key text unique`, `name`, `description`, `industry_id`, `tier theme_tier`, `status theme_status`, `commercial_product_id nullable` (premium and exclusive themes link to a catalogue product), `preview_media_path`, `created_by`.

### `theme_versions`

`id`, `theme_id`, `semver text`, `engine_min_version`, `manifest jsonb` (supported section types and variants, colour and font options, layout shells, feature compatibility keys), `status`, `released_at`. Unique `(theme_id, semver)`. The manifest is generated from the theme package at release and stored so the admin UI and compatibility engine need not load theme code.

### `theme_section_support`

`theme_version_id`, `section_type`, `variants text[]`, `fallback_section_type nullable`. Used by compatibility reports.

### `theme_migrations`

`from_theme_version_id`, `to_theme_version_id`, `transform_key`, `report_template`. A row declares that a deterministic transformer exists between two theme versions (for example mapping a `hero_split` variant to `hero_centered`).

### `theme_purchases`

`id`, `business_id`, `theme_id`, `order_line_item_id`, `granted_at`, `revoked_at`. A theme purchase is also represented as an entitlement (`theme:{theme_key}`); this table is the commercial record.

## 6. Commercial catalogue and pricing

### `commercial_products`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| sku | text unique | Stable code. |
| name, description | text | Customer-facing. |
| category | product_category | The 16 required categories. |
| status | `draft`, `active`, `inactive`, `archived` | Activation and archiving. |
| is_advertised | boolean, default false | Added by ADR-0009 (migration 0900). The public price list shows only active, advertised products with a published price. Never true for add-ons (check constraint). Changes are audited. |
| is_recurring_capable | boolean | |
| min_quantity, max_quantity | int nullable | |
| unit_label | text nullable | For example `page`, `landing page`. |
| metadata | jsonb | For example theme id, domain TLD. |
| created_by, updated_by, created_at, updated_at | | |

### `price_records`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| product_id | uuid FK | |
| currency | char(3) | One product can have a record per currency. |
| amount_minor | bigint | Flat or unit amount. |
| pricing_model | pricing_model | |
| tiers | jsonb nullable | For `tiered` and `volume`: array of `{from_qty, to_qty, unit_amount_minor}`. |
| billing_interval | billing_interval | |
| renewal_amount_minor | bigint nullable | Renewal price if different. |
| tax_rule_id | uuid nullable | |
| is_promotional | boolean | Promotional prices are normal records with promo flag and promo window. |
| effective_from | timestamptz not null | |
| effective_to | timestamptz nullable | |
| version | int | Increases per `(product_id, currency, billing_interval)`. |
| status | `draft`,`pending_approval`,`approved`,`published`,`superseded`,`archived` | |
| created_by, approved_by, published_by | uuid | |
| created_at, published_at | | |

Constraint: an exclusion constraint on `(product_id, currency, billing_interval, tstzrange(effective_from, effective_to))` for rows where `is_promotional = false and status = 'published'` prevents overlapping standard prices. Published rows are immutable (trigger denies updates other than `effective_to` and `status` transitions).

### `product_included_items`

`product_id`, `included_product_id`, `quantity`, `notes`. Records what a bundle (for example the flagship package) includes, such as first-year hosting and eligible domain registration. Included items are shown at zero charge on quotes and orders but keep a real product reference for renewal pricing and cost reporting.

### `price_schedules`

`id`, `product_id`, `new_price_record_id`, `scheduled_for`, `status`. Scheduling a change creates a draft price record and a schedule row. A job (or the effective-date query itself) promotes it. The effective-date query is authoritative; no job is needed to *make a price active*.

### `discount_rules`, `discount_targets`

`discount_rules`: `id`, `code text nullable unique`, `name`, `type ('percentage','fixed','bundle')`, `value`, `currency nullable`, `starts_at`, `ends_at`, `max_redemptions`, `redemptions int`, `per_business_limit`, `stackable boolean`, `min_subtotal_minor`, `status`. `discount_targets` ties to products or categories.

### `tax_rules`

`id`, `name`, `rate_bps int`, `inclusive boolean`, `applies_to_category`, `effective_from`, `effective_to`, `status`. **Which rate and whether prices display inclusive or exclusive is an open business decision**; the schema supports both.

### `fee_rules`

`id`, `name`, `kind ('payment_gateway','handling','other')`, `calc ('percentage','fixed','percentage_with_cap')`, `value`, `cap_minor`, `passed_to_customer boolean default false`. Default is **not** passed to the customer, matching the rule that gateway charges are separate from EDS service prices unless explicitly configured.

### `feature_definitions` and `product_feature_grants`

`feature_definitions`: `key text PK` (for example `max_pages`, `max_landing_pages`, `max_catalog_items`, `payment_gateway`, `booking`, `online_ordering`, `business_email`, `advanced_analytics`, `staff_accounts`, `enquiry_export`, `theme:<key>`), `kind ('boolean','limit','quantity')`, `description`, `default_value`.

`product_feature_grants`: `product_id`, `feature_key`, `grant_value`, `grant_mode ('set','add')`, `duration_months nullable`. Example: the core package grants `max_pages = 5` (set), `max_landing_pages = 1` (set), `enquiry_export = true`. An additional page product grants `max_pages` +1 each (add, multiplied by quantity).

### `product_compatibility`

`product_id`, `requires_feature_key nullable`, `requires_product_id nullable`, `excludes_product_id nullable`, `industry_id nullable`. Evaluated by EntitlementService before a quote is accepted.

### `quotes` and `quote_items`

`quotes`: `id`, `business_id nullable` (anonymous visitor quotes allowed before registration, attached to a session token), `session_token_hash`, `status`, `currency`, `valid_until`, `subtotal_minor`, `discount_minor`, `tax_minor`, `fees_minor`, `total_due_now_minor`, `recurring_summary jsonb`, `pricing_engine_version`, `calculation_hash`, `created_at`.

`quote_items`: `quote_id`, `product_id`, `price_record_id`, `quantity`, `unit_amount_minor`, `line_subtotal_minor`, `discount_minor`, `tax_minor`, `billing_interval`, `snapshot jsonb`.

A quote stores the **ids and values** it used, so recomputation at checkout compares against the same `price_record_id` set and rejects if any has been superseded (stale pricing prevention).

## 7. Orders, payments, entitlements, subscriptions

### `orders`

`id`, `order_number text unique` (human readable), `business_id`, `quote_id`, `status order_status`, `currency`, `subtotal_minor`, `discount_minor`, `tax_minor`, `fees_minor`, `total_minor`, `totals_snapshot jsonb`, `placed_at`, `paid_at`, `fulfilled_at`, `created_by`. Money columns are immutable after `placed_at` (trigger).

### `order_line_items`

`id`, `order_id`, `business_id`, `product_id`, `product_snapshot jsonb` (name, sku, category, grants at time of purchase), `price_snapshot jsonb` (the full price record, discount applied, tax rule used), `quantity`, `unit_amount_minor`, `line_total_minor`, `billing_interval`, `renewal_amount_minor`, `renews_at`. Immutable.

### `payments`

`id`, `order_id`, `business_id`, `provider text default 'paystack'`, `provider_reference text unique`, `provider_transaction_id`, `status payment_status`, `amount_minor`, `currency`, `gateway_fee_minor nullable` (recorded from Paystack response), `channel`, `authorization_ref_encrypted` (reference for recurring charges if used; never card numbers), `paid_at`, `verified_at`, `verified_by_method ('webhook','verify_api','reconciliation')`, `raw_verify_response jsonb`.

A payment moves to `succeeded` **only** inside the verification function, which requires: provider says success, amount equals `orders.total_minor`, currency equals order currency, reference matches.

### `payment_events`

Append-only inbox for webhooks: `id`, `provider`, `event_id text` (unique with provider for idempotency), `event_type`, `signature_valid boolean`, `payload jsonb`, `received_at`, `processed_at`, `process_result`, `error`.

### `refunds`

`id`, `payment_id`, `order_id`, `amount_minor`, `reason`, `status`, `provider_refund_id`, `requested_by`, `approved_by`, `entitlement_action ('none','revoke','suspend')`.

### `invoices`

`id`, `order_id`, `business_id`, `invoice_number unique`, `type ('receipt','invoice','credit_note')`, `issued_at`, `document_path`, `totals jsonb`.

### `entitlements` and `entitlement_events`

`entitlements`: `id`, `business_id`, `feature_key`, `kind`, `bool_value`, `quantity`, `status entitlement_status`, `valid_from`, `valid_until nullable`, `source_line_item_id`, `source_subscription_id nullable`, `created_at`. Index `(business_id, feature_key, status)`. The effective value for a feature is computed by `private.effective_entitlement(business_id, feature_key)` as a security-definer function so that application code and RLS policies share one definition (sum for `add` grants, max for `set`).

`entitlement_events`: append-only record of grant, adjust, expire, revoke.

### `subscriptions`, `subscription_events`, `price_change_notices`

`subscriptions`: `id`, `business_id`, `order_line_item_id`, `product_id`, `status`, `billing_interval`, `current_amount_minor`, `currency`, `current_period_start`, `current_period_end`, `next_renewal_at`, `provider_plan_code`, `provider_subscription_code`, `cancel_at_period_end`, `price_record_id` (price the customer agreed to).

`price_change_notices`: `id`, `subscription_id`, `old_price_record_id`, `new_price_record_id`, `notice_sent_at`, `effective_after`, `consent_status ('not_required','pending','accepted','declined')`, `consented_at`. A renewal at a new price is blocked until the notice period has elapsed and consent policy is satisfied.

## 8. Production, domains, support, notifications

### Workflow spine: templates, projects, tasks, approvals (implemented, migration 0010, ADR-0009)

Replaces `production_jobs` and `production_events` as the state machine. Offers, workflow templates and projects are separate.

| Table | Purpose |
|-------|---------|
| `workflow_templates`, `workflow_template_versions` | A template key and its numbered versions (`draft`, `published`, `retired`). A published version is immutable: triggers reject edits to it and to its stages, transitions and tasks. Publishing validates the graph (one initial stage, a terminal stage, no dead ends, everything reachable). |
| `workflow_stages` | Key, internal name, **client label**, `spine` position, human or automated, required staff role, optional SLA (empty until the pilot), initial and terminal flags. |
| `workflow_transitions` | Legal moves between stages of the same version (composite foreign keys), whether the system may perform it, whether a reason is required, and guards (`stage_tasks_done`, `approved`). |
| `workflow_stage_tasks` | Tasks created each time a project enters a stage. |
| `projects` | One engagement running one pinned template version. Optional business (null for a prospect), accountable staff owner, hold flag, funding (`verified_payment` or labelled `prototype_manual`), closed time. |
| `project_events` | Append-only history and the source of the timeline. |
| `project_tasks` | Generated and ad hoc tasks, assignee, status, blocking flag, due time. |
| `project_approvals` | Append-only. Who decided, which exact version, comment; staff-recorded approvals carry a reason and evidence. |

Writes happen only through definer functions in `private` (`create_project`, `transition_project`, `fund_project_prototype`, `fund_project_verified`, `link_project_business`, `set_project_owner`, `hold_project`, `add_task`, `assign_task`, `close_task`, `record_project_approval`, `publish_workflow_version`). Triggers reject any write that did not come through one, including from the service role. API roles hold no insert, update or delete on the project tables. Universal rules in `transition_project`: no stage after "accepted" without funding; a business must be linked from "discovery" on. Clients read only the `project_timeline` view: client-visible events of their own businesses, with client labels and no internal detail.

Orders require a business, so a project that is still a prospect gets a prospect-status business when its order is created (provisioning completes it); until then the project holds prospect name, email and phone. Provisioning (migration 0011, section 3 `business_invitations`) links the business through `provision_business`, which staff may run before funding (D-56); `link_project_business` remains the admin path for linking an existing business.

### Superseded: `production_jobs`, `production_events`, `qa_results`, `review_tasks`

The earlier proposal, kept for reference. `qa_results` and `review_tasks` remain planned as records attached to a project. `production_jobs`: `id`, `business_id`, `website_id`, `order_id`, `state production_state`, `priority`, `risk_score`, `assigned_operator`, `sla_due_at`, `last_error`, `attempts`. `production_events`: append-only state transitions with actor and payload. `qa_results`: `job_id`, `check_key`, `result ('pass','warn','fail')`, `details jsonb`. `review_tasks`: `job_id`, `reason`, `status`, `reviewer`, `decision`, `notes`.

### `domains`, `domain_events`, `dns_checks`

`domains`: `id`, `business_id`, `website_id`, `hostname citext unique`, `is_primary`, `status domain_status`, `ownership domain_ownership`, `registrar text`, `registrant_name`, `registrant_email`, `registered_at`, `expires_at`, `auto_renew`, `renewal_cost_minor`, `vercel_verification jsonb`, `ssl_status`, `dns_instructions jsonb`, `last_checked_at`, `last_error`. Unique hostname across the platform is what makes host-to-tenant resolution unambiguous.

`dns_checks`: `domain_id`, `checked_at`, `record_type`, `expected`, `observed`, `ok`.

### `support_tickets`, `support_messages`, `notifications`

`support_tickets`: `id`, `business_id`, `category_id`, `subject`, `status`, `priority`, `assigned_to`, `created_by`, `sla_due_at`. `support_messages`: `ticket_id`, `author_user_id`, `author_type`, `body`, `internal_note boolean`. `notifications`: `id`, `business_id`, `user_id nullable`, `channel ('email','in_app')`, `template_key`, `payload jsonb`, `status`, `provider_message_id`, `sent_at`.

## 9. Key indexes (initial)

| Table | Index | Purpose |
|-------|-------|---------|
| domains | unique `(hostname)` | Host resolution in middleware. |
| price_records | `(product_id, currency, billing_interval, effective_from desc)` where status = 'published' | Active price lookup. |
| entitlements | `(business_id, feature_key, status)` | Gate checks. |
| enquiries | `(business_id, status, created_at desc)` | Inbox lists. |
| catalog_items | `(website_id, category_id, sort_order)` where deleted_at is null | Site rendering. |
| payment_events | unique `(provider, event_id)` | Webhook idempotency. |
| orders | `(business_id, placed_at desc)`; unique `(order_number)` | History. |
| production_jobs | `(state, sla_due_at)` | Operator queue. |
| audit_events | `(business_id, occurred_at desc)` | Customer and admin audit views. |
| business_memberships | `(user_id)` | RLS membership lookup. |

## 10. Row Level Security outline

All tables in `public` and `audit` have RLS **enabled** and at least one policy. RLS is not forced on the table owner: the security-definer helper functions run as the owner and would otherwise recurse into the policies they serve, while every API role (`anon`, `authenticated`) is always subject to RLS (see [ADR-0003](decisions/0003-row-level-security-model.md)). No table is readable by the `anon` role except through explicit security-definer functions or reviewed views that return only published content.

### Helper functions (in `private`, security definer, stable)

```sql
-- Returns the business ids the current user may access, with minimum role.
create function private.my_business_ids(min_role membership_role default 'viewer')
returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.business_id
  from public.business_memberships m
  where m.user_id = (select auth.uid())
    and m.accepted_at is not null
    and case min_role
          when 'viewer' then true
          when 'editor' then m.role in ('editor','owner')
          when 'owner'  then m.role = 'owner'
        end;
$$;

create function private.staff_role()
returns staff_role language sql stable security definer set search_path = '' as $$
  select s.role from public.staff_profiles s
  where s.user_id = (select auth.uid()) and s.active;
$$;
```

### Policy patterns

| Pattern | Applies to | Rule |
|---------|-----------|------|
| Tenant read | content, catalogue, enquiries, media, orders, entitlements, domains, tickets | `business_id in (select private.my_business_ids('viewer'))` |
| Tenant write | content, catalogue, media, enquiry status | `business_id in (select private.my_business_ids('editor'))` with `with check` repeating the same expression, so a row cannot be moved to another tenant. |
| Owner only | subscription consent, staff management, data export and deletion requests | `my_business_ids('owner')`. |
| Customer cannot write | `orders`, `order_line_items`, `payments`, `entitlements`, `price_records`, `publications` | No insert, update or delete policy for customers. Changes only through server code using the service role or security-definer functions after validation. |
| Staff read | most tenant tables | `private.staff_role() is not null`. Support is read-only. |
| Staff write | catalogue, theme and pricing tables | `private.staff_role() in ('admin','super_admin')`. Price publication additionally requires `super_admin` approval when approval is enabled. |
| Public catalogue | `themes`, `theme_versions`, active `commercial_products` and currently effective `price_records` | `select` allowed for `anon` and `authenticated` on published rows only through views that exclude cost and internal metadata. Pricing for quotes is nevertheless computed server-side. |
| Public site | published snapshots | **Not exposed through table policies.** Read by the tenant renderer using a narrowly scoped server function `private.get_published_site(hostname)`. |
| Audit | `audit.audit_events` | Insert via function; select for staff admin and for owners (their own business, filtered columns). |

### Storage policies

Bucket `tenant-media` (private by default). Object path prefix `business/{business_id}/`. Policy: `(storage.foldername(name))[2]::uuid in (select private.my_business_ids('editor'))` for insert, update, delete; select uses viewer. Public delivery uses signed or transformed URLs from published snapshots, or a separate public bucket `published-media` populated at publication time (open decision: signed URLs versus a public published bucket; the second is simpler and cheaper for CDN caching).

### Service role usage

The service role key bypasses RLS. It is used only in server-only modules: webhook handler, provisioning jobs, the tenant renderer's published-site function, and admin operations after explicit staff authorisation checks. It is never imported by client components, enforced by a lint rule and by the `server-only` package.

## 11. Data retention hooks (cross-reference doc 16)

| Data | Proposed handling |
|------|-------------------|
| Enquiries | Retained while the business is active. Deleted or anonymised after a configurable period post-closure. Customers can export before deletion. |
| Payments, orders, invoices | Retained for the legally required financial period (to be confirmed by EDS counsel). |
| Audit events | Retained long term, partitioned, archived to cold storage. |
| Media | Removed after business deletion once the grace period passes. |
| Notifications | Short retention (for example 90 days) for delivery logs. |

## 12. Migration approach

1. All schema changes are SQL migrations in `supabase/migrations/`, reviewed like code.
2. Every migration that adds a tenant table must add its RLS policies and an isolation test in the same change (CI fails otherwise).
3. Seed data (industries, feature definitions, initial catalogue and the baseline package price) is a separate seed script, flagged as seed so the baseline ₦47,500 is entered as data through the same code path an administrator would use.
