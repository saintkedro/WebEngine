# ADR-0006: Phase 1 schema scope and deviations from doc 04

**Status:** Accepted (Phase 1)

## Context

Doc 18 scopes Phase 1 to identity, tenancy, audit and the commercial catalogue (pricing and entitlements). Doc 04 describes the full target schema.

## Decision

Migrations in `supabase/migrations/` implement:

| Migration | Contents |
|-----------|----------|
| `…0100_foundation` | Schemas `private`, `audit`, `extensions`; extensions; shared enums; utility trigger functions. |
| `…0200_identity_tenancy` | `industries`, `businesses`, `business_memberships`, `staff_profiles`, `impersonation_sessions`; RLS helper functions. |
| `…0300_audit` | `audit.audit_events` (append-only); `log_audit`; audited business creation; time-bound impersonation start and end. |
| `…0400_commercial_catalogue` | `platform_settings`, `feature_definitions`, `commercial_products`, included items, feature grants, compatibility, tax, fee and discount rules, `price_records` with lifecycle trigger, `publish_price_record`, `resolve_price`, `public_price_list`. |
| `…0500_orders_entitlements` | `quotes`, `quote_items`, `orders`, `order_line_items` (immutable snapshots), `entitlements`, `entitlement_events`, `effective_entitlement`, `grant_entitlements_for_line_item`. |
| `…0600_privilege_hardening` | Privilege revocations described in ADR-0003. |

Deviations from doc 04, all deliberate:

1. **No `price_schedules` table.** A scheduled change is a published `price_records` version with a future `effective_from`. The exclusion constraint `price_records_no_overlap` prevents two standard prices covering the same moment.
2. **No `price_change_approvals` table.** Approval state lives on the price record (`submitted_by`, `approved_by`, `published_by` and timestamps) and every publication writes an audit event. The four-eyes rule (`platform_settings.pricing.require_four_eyes`) is enforced in the database trigger: the approver may not be the creator, the last editor or the submitter. Approval and publication need a super administrator.
3. **`platform_settings` added** for runtime commercial settings (four-eyes rule, default quote validity).
4. **`audit_events` is not yet partitioned** and has no `ip` column. Partitioning is planned for Phase 8 (scale hardening). IP capture waits for the retention and hashing policy (doc 16).
5. **Feature grants store typed values** (`bool_value`, `quantity`, `grant_mode`, `duration_months`) instead of a single `grant_value`.
6. **Payments, subscriptions and price-change notices are deferred** to Phase 6 with the Paystack integration. `entitlements.source_type` already allows `subscription`.
7. **Orders exist without a payment flow.** Entitlements can only be granted from an order whose status is paid, and only by the service role; no Phase 1 code marks an order paid.

## Consequences

- The schema is smaller than doc 04 but keeps every commercial integrity rule: versioned, frozen, approved prices; immutable order snapshots; idempotent, auditable entitlement grants.
- Doc 04 remains the target; later phases add the remaining tables with their own migrations.
