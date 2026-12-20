# 13. Add-on Purchasing, Entitlements and Activation

**Status:** Proposal. **[Confirmed]** requirements: administratively configurable add-on catalogue, purchase workflow, backend-enforced entitlements, one-time and recurring add-ons, no reliance on frontend visibility.

## 1. Concepts

| Concept | Meaning |
|---------|---------|
| Commercial product | Something EDS sells (package, add-on, theme, service). Defined in `commercial_products`. |
| Feature definition | A capability or limit the platform can enforce (`max_pages`, `booking`, `payment_gateway`). Defined in `feature_definitions`. |
| Feature grant | What a product gives when purchased (`product_feature_grants`). |
| Entitlement | A business's current holding of a feature (`entitlements`), with source order line, validity and status. |
| Gate | Server-side check that requires an entitlement before an action or data access. |

The add-on catalogue is simply the set of `commercial_products` flagged as add-ons (categories such as `booking_system`, `online_ordering`, `payment_integration`, `catalogue_enhancement`, `business_email`, `additional_page`, `integration`, `professional_service`). Administrators configure them in "Pricing and Commercial Settings", so the list in the brief is a starting set, not code.

## 2. Initial feature definitions

Keys are proposals. The full list is administratively extendable, but a feature only has an effect when platform code checks it.

| Feature key | Kind | Granted by | Enforced where |
|-------------|------|------------|----------------|
| `max_pages` | limit | Core package (set), additional pages (add) | Page creation, blueprint expansion, publication |
| `max_landing_pages` | limit | Core package (set to one), additional landing pages (add) | Landing page creation, publication |
| `max_catalog_items` | limit | Core package default, catalogue enhancement (add or set) | Catalogue create and import |
| `max_media_storage_mb` | limit | Core package, upgrades | Upload |
| `theme:<key>` | boolean | Essential: all by default. Premium or exclusive: purchase | Theme apply and publish |
| `enquiry_export` | boolean | Core package | Export action |
| `enquiry_management_plus` | boolean | Enquiry enhancement add-on | Tags, notes, assignments |
| `advanced_enquiry_forms` | boolean | Add-on | Custom form builder within allowed field types |
| `payment_gateway` | boolean | Payment integration add-on | Checkout components on tenant site, API routes |
| `online_ordering` | boolean | Add-on | Ordering routes and manager screens |
| `booking` | boolean | Add-on | Booking routes and manager screens |
| `business_email` | quantity | Add-on (mailboxes) | Email provisioning jobs |
| `seo_enhanced` | boolean | Add-on | Additional SEO controls and reports |
| `advanced_analytics` | boolean | Add-on | Analytics dashboards and data collection scope |
| `staff_accounts` | limit | Add-on (seats) | Membership invitations |
| `integrations:<key>` | boolean | Add-on | Specific integration activation |
| `support_level` | enum | Core package (basic) or maintenance plan | Support ticket priority and SLA display |
| `hosting_active` | boolean with expiry | Core package year one, hosting renewal | Site serving and publication |
| `domain_managed` | boolean with expiry | Domain product | Domain management features |

`hosting_active` has special meaning: when it expires, the policy defined by EDS (grace period, then suspension of public serving) applies. Policy values are open decisions.

## 3. Add-on purchase workflow

```mermaid
sequenceDiagram
  participant C as Customer
  participant M as Website Manager
  participant E as EntitlementService
  participant P as PricingService
  participant O as OrderService
  participant G as Paystack
  participant W as Webhook and verification
  participant J as Activation job
  participant N as Notifications

  C->>M: Select add-on
  M->>E: checkCompatibility(business, product)
  E-->>M: eligible, or blocked with reason
  M->>P: createQuote(add-on, quantity)
  P-->>M: Itemised quotation with expiry
  M-->>C: Show quotation
  C->>M: Confirm purchase
  M->>P: revalidateQuote
  M->>O: createOrderFromQuote
  O->>G: initialize (amount from order)
  C->>G: Pay
  G->>W: charge.success (signed)
  W->>G: verify by reference
  W->>O: settle only if amount, currency and reference match
  O->>J: enqueue activation
  J->>E: grantFromLineItem
  J->>N: confirmation email and in-app message
  E-->>M: Feature now enabled
```

### Step rules

1. **Compatibility check** (`product_compatibility`): required features or products, exclusions (an add-on that conflicts with another), industry restrictions, theme support (some features only display on themes that support them), and limits (for example quantity maxima). The result carries a human-readable reason shown to the customer.
2. **Quote:** the standard pricing pipeline (doc 08). Includes prorating policy if an add-on is bought mid-term (**open business decision**: align to the hosting anniversary, or independent term).
3. **Confirmation:** customer sees due-now, recurring and renewal amounts before confirming.
4. **Payment and verification:** identical to the flagship flow (doc 15). **No entitlement is granted when the customer returns from the payment page.** Only the backend settlement function grants.
5. **Activation:** `grantFromLineItem` is idempotent (keyed by line item and feature). It writes `entitlements` and `entitlement_events`, and enqueues any provisioning (for example mailbox creation, which has its own status and failure handling).
6. **Notification:** receipt, confirmation, and next steps for configuring the feature.
7. **Provisioning-heavy add-ons** (business email, payment gateway account setup, integrations) enter a **fulfilment state** (`provisioning`) with an operator task. The entitlement may be `active` for gating while a separate `fulfilment_status` shows setup progress. The customer sees an honest "setup in progress" status.

## 4. One-time versus recurring add-ons

| Type | Entitlement validity | Renewal |
|------|---------------------|---------|
| One-time (for example additional page, setup fee) | No expiry (`valid_until` null) | None |
| Annual or monthly | `valid_until` set to current period end | Subscription or renewal quote extends validity after verified payment |
| Time-bound with included first year | `valid_until` at first anniversary | Renewal reminders then renewal quote |

Expiry behaviour is defined per feature in `feature_definitions` (**[Proposal]**):

| Behaviour | Example |
|-----------|---------|
| `retain_data_disable_feature` | Booking: data kept, new bookings disabled, customer may renew |
| `read_only` | Enquiry management plus: stays visible but read-only |
| `suspend_service` | Hosting: public site served per grace policy, then suspended |
| `downgrade_to_limit` | Extra pages: pages remain but cannot be edited beyond included count |

No expiry behaviour deletes customer data automatically. Deletion is a separate, notified, policy-driven process.

## 5. Enforcement ("gates")

**[Confirmed]** Do not rely on frontend visibility alone.

### 5.1 Where gates live

| Gate point | Example |
|-----------|---------|
| Server Actions and route handlers | `await entitlements.require(ctx.businessId, 'max_pages', { needed: pageCount + 1 })` before creating a page |
| Database | Triggers as a safety net on `website_pages` (page count versus limit) and `catalog_items` (item count versus limit) so a code path that forgets the check cannot exceed the limit |
| Tenant renderer | Feature routes (booking, ordering) return 404 unless the feature is active for the website's business |
| Jobs | Provisioning jobs re-check entitlements before acting |
| Publication | `entitlement_compliance` check before activation: published content never exceeds current entitlements |

### 5.2 UI behaviour

The UI reads the same `getEffective` values to decide what to show (upgrade prompts, disabled buttons). This is only user experience. Every operation is checked again on the server.

### 5.3 Effective value calculation

`effective(feature)` combines active, non-expired, non-revoked grants:

- boolean: true if any active grant is true.
- limit or quantity with `set` mode: maximum of `set` grants.
- `add` mode: sum of add grants plus the highest `set` base.

The function is implemented once in the database (`private.effective_entitlement`) and wrapped by the package, so triggers, policies and application code agree.

### 5.4 Failure messaging

Gate failures return typed errors that the UI turns into plain-language prompts such as "Your plan includes 5 pages. Add more pages?" with the live price fetched from the pricing service (never typed into copy).

## 6. Revocation and refunds

| Event | Entitlement effect |
|-------|--------------------|
| Full refund of a line item | Entitlements from that source are `revoked`. Content beyond the new limits is **not deleted**; it is flagged and cannot be published until compliant, with customer notification. |
| Partial refund | Defined per refund (`entitlement_action`). Default: no revocation unless an administrator chooses. |
| Chargeback or reversal | `suspended` pending investigation. |
| Expired subscription | Per feature expiry behaviour above. |
| Administrative grant (goodwill, partnership, referral reward) | Entitlement with source `admin_grant`, reason and approver recorded in the audit log. |

## 7. Data model recap

`entitlements` rows always reference a source (`source_line_item_id` or `source_subscription_id` or an `admin_grant` record). A report can reconcile every active entitlement to a paid order or an approved grant. A scheduled integrity job reports entitlements with no valid source.

## 8. Test scenarios

1. Customer without `booking` calls the booking API directly: rejected.
2. Customer returns from the payment page but webhook has not arrived: no entitlement, UI shows pending.
3. Webhook arrives twice: single grant (idempotency).
4. Paid amount lower than order total: no settlement, alert raised.
5. Price changed between quote and confirmation: stale quote detected, new quote required.
6. Limit reached (`max_pages`): server rejects creation even with a modified request. The database trigger blocks a bypass.
7. Refund and revocation: content flagged, publication blocked until compliant.
8. Subscription lapse: feature behaviour matches the configured expiry behaviour.
9. Cross-tenant: customer A cannot purchase for or activate features on business B.
