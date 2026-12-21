# 08. Central Pricing Engine Architecture

**Status:** Proposal. **[Confirmed]** This is a mandatory core architectural requirement: no commercial price is hardcoded anywhere. The administrator can change the flagship price (initial baseline ₦47,500) without a code change.

## 1. Design summary

| Question | Answer |
|----------|--------|
| What do we recommend? | A single `domain-pricing` package and set of tables that own products, price records, schedules, discounts, taxes, fees and quotations. Every consumer (staff quote tool, order payment, add-on purchases, theme purchases, renewals, admin reports, the public price endpoint) calls it. *Amended by [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md): the calculator is a staff tool, and there is no public calculator or anonymous quote at launch.* |
| Why? | One source of truth prevents price drift, makes audit simple, and makes the rule "backend recomputes everything" testable in one place. |
| Alternatives | Prices in configuration files (needs a deploy per change, no audit). Prices in the payment gateway only (loses history, ties pricing to one provider, no quote logic). A third-party billing system such as Stripe Billing (not assumed available for Nigeria, and does not remove the need for local logic). Hard-coded constants (prohibited). |
| Cost | Moderate build effort (about the size of Phase 5 in the roadmap, with the data model designed in Phase 1). |
| Risks | Complexity creep in discount and tax logic. Mitigation: start with a small, well-tested rule set (percentage, fixed, coupon code, bundle) and expand only with evidence. Human error in price publishing. Mitigation: approval workflow, previews and sanity checks (see section 6). |

## 2. Separation of concerns

```mermaid
flowchart TB
  subgraph catalogue [Catalogue]
    Products[commercial_products]
    Grants[product_feature_grants]
    Compat[product_compatibility]
  end
  subgraph prices [Prices]
    Records[price_records versioned]
    Schedules[price_schedules]
    Promos[promotional price records]
  end
  subgraph rules [Rules]
    Discounts[discount_rules]
    Taxes[tax_rules]
    Fees[fee_rules]
  end
  subgraph runtime [Runtime]
    Quote[Quote engine]
    Snapshot[Order snapshot builder]
  end
  Products --> Quote
  Records --> Quote
  Discounts --> Quote
  Taxes --> Quote
  Fees --> Quote
  Compat --> Quote
  Quote --> Snapshot
  Grants --> Snapshot
```

Product definitions say **what** is sold and what entitlements it grants. Price records say **how much, in which currency, how often, from when to when**. A product may exist without a price (draft) and cannot be sold without a published, currently effective price.

## 3. Catalogue structure

The 16 required categories (see `product_category` enum) each contain products. Examples of the data, **not** of values (no amounts appear here because amounts are data):

| Category | Example products (names are illustrative) | Pricing model typically used | Billing |
|----------|--------------------------------------------|------------------------------|---------|
| core_package | EDS Business Launch Package | flat | one_time (with included first-year hosting and domain) |
| premium_theme | A premium theme | flat | one_time |
| additional_page | Extra website page | per_unit | one_time |
| additional_landing_page | Extra marketing landing page | per_unit | one_time |
| payment_integration | Online payment integration | flat | one_time plus optional annual |
| booking_system | Booking and appointments | flat | one_time or annual |
| online_ordering | Online ordering | flat | one_time or annual |
| catalogue_enhancement | Advanced product catalogue | flat or tiered by item count | annual |
| business_email | Business email setup | per_unit (mailboxes) | one_time plus annual |
| hosting | Hosting renewal | flat | annual |
| domain_registration | Domain registration (per extension) | flat per TLD | one_time or annual |
| domain_renewal | Domain renewal (per extension) | flat per TLD | annual |
| maintenance | Maintenance plan | flat | monthly or annual |
| professional_service | Content creation, SEO, custom design | flat or per_unit (hours or items) | one_time |
| integration | Third-party integration | flat | one_time |
| future_product | Placeholder for later offerings | any | any |

**Included versus purchased:** the flagship package includes first-year domain and hosting. In the model, the core package product has *included components* (`product_included_items`: domain registration product reference with quantity 1, hosting product reference with quantity 1, theme tier essential). Included components appear on the quote and invoice with a zero charge but a real reference to the underlying product, so renewal pricing and cost reporting work later. The domain cost to EDS varies by extension, so the included allowance is expressed as "eligible extensions" in `metadata` and any extension outside the eligible list is charged as a price difference. **Which extensions are eligible is an open business decision.**

## 4. Price records

Attributes follow the brief. See [04-database-schema.md](04-database-schema.md) section 6.

### 4.1 Lifecycle

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> pending_approval: submit
  pending_approval --> approved: approver accepts
  pending_approval --> draft: approver rejects
  approved --> published: publish now or at effective_from
  published --> superseded: newer record becomes effective
  published --> archived: product archived
  superseded --> [*]
  archived --> [*]
```

- Editing a published price **creates a new version**. The previous record stays for history and for snapshots.
- A published record's amount is immutable. Only its `effective_to` may be set when superseded.
- **Scheduled changes** are new records with a future `effective_from`. The active price is always derived by query: the published record for the product, currency and interval whose window contains "now". No cron job is needed to flip prices, so a missed job cannot leave a stale price.
- **Promotional prices** are separate records with `is_promotional = true`, a promotion window, and precedence over the standard record while active.

### 4.2 Resolving the active price

```text
resolvePrice(product, currency, interval, at):
  candidates = published price_records where
      product_id = product and currency = currency and billing_interval = interval
      and effective_from <= at and (effective_to is null or effective_to > at)
  if any promotional candidate: choose the promotional with the latest effective_from
  else choose the standard candidate (exclusion constraint guarantees at most one)
  if none: product is not purchasable (error, never a silent default)
```

### 4.3 Pricing models supported

| Model | Calculation | Example use |
|-------|-------------|-------------|
| flat | `amount` | Package, theme |
| per_unit | `amount * quantity` within min and max | Additional pages |
| tiered | Each quantity band priced at its own unit amount | Catalogue item limits |
| volume | The whole quantity priced at the band the total falls into | Mailboxes |
| usage_based | Metered quantity from a usage record, billed in arrears | Future (storage overage), design hook only |

Currency-specific prices are separate records per currency. **No automatic conversion** is applied at checkout. If a currency has no published record, that currency is not offered.

## 5. Calculation pipeline

```mermaid
flowchart TB
  Req[QuoteRequest: items, quantities, currency, interval choice, discount code] --> V1[Validate items and quantity limits]
  V1 --> V2[Check compatibility and existing entitlements]
  V2 --> P[Resolve active price per item at now]
  P --> L[Compute line subtotals]
  L --> D[Apply discounts in defined order]
  D --> T[Apply tax rules]
  T --> F[Add configured fees]
  F --> S[Summarise: due now, recurring, renewals]
  S --> Q[Persist quote with price_record ids and hash]
```

Deterministic rules:

1. Integer arithmetic only, in minor units. Rounding rule defined once (round half up on each line after tax, then sum lines), documented and tested.
2. Discount order: line-level promotions, then coupon codes, then bundle rules, then order-level discounts. A `stackable` flag controls combination. The default is non-stackable, best single discount for the customer.
3. Tax applied per line according to `tax_rules`. Display mode (inclusive or exclusive) is configured, not assumed.
4. Fees: gateway fees are **not** added unless an administrator configures `passed_to_customer = true` on a fee rule. The default honours the rule that gateway charges are separate from EDS service prices.
5. Summary separates **due now**, **recurring charges** (with interval and next date) and **renewal charges** (for example first-year inclusions renewing at the renewal price).

### Quote output (what customers see)

| Section | Content |
|---------|---------|
| Selected services | Name, quantity |
| Individual prices | Unit and line amounts |
| One-time charges | Subtotal |
| Recurring charges | Amount, interval, first charge date |
| Renewal charges | What renews, when, at what price (the **current** renewal price, labelled as subject to the notice policy) |
| Discounts | Each applied rule and amount |
| Taxes and fees | Itemised if any |
| Total payable now | Final amount |
| Validity | Expiry date and time of the quote |

## 6. Administrative controls: "Pricing and Commercial Settings"

### 6.1 Capabilities (maps to FR-PRC-02)

1. Create and edit products and services in any of the 16 categories, with grants and compatibility rules.
2. Create price versions: one-time, monthly, annual, quantity-based, per-page, tiered, usage-based, with min and max quantity.
3. Create promotional prices and discount rules (percentage, fixed, coupon, bundle, limited redemptions, schedule).
4. Schedule future price changes with an effective date.
5. Activate, deactivate and archive offerings.
6. Configure taxes, fees and currency-specific prices.
7. View history, diff between versions, and audit log.

### 6.2 Permissions and approvals

| Role | Capability |
|------|-----------|
| `operator`, `support` | No pricing access. |
| `admin` | Draft and submit price changes and discounts. |
| `super_admin` | Approve and publish. Can be configured so that the submitter cannot approve their own change (four-eyes rule, recommended for the flagship package and any change larger than a configurable percentage). |

Safeguards when publishing:

- Preview showing the **impact**: how the change appears in the staff quote tool, the public price endpoint and order payment, the number of active quotes affected, the number of subscriptions affected, and the percentage change.
- Block or require explicit confirmation when a change exceeds a threshold or sets a price of zero.
- Every transition writes an `audit_events` row with before and after values.

## 7. Quotations

- Created by `createQuote`, stored in `quotes` and `quote_items`, with `valid_until` (default validity is a configurable setting, a business decision; a short default such as 24 hours to a few days is proposed).
- A quote records the exact `price_record_id` used for each line and a `calculation_hash` over all inputs and results.
- **Returned token:** an opaque quote id (and, for guests, a hashed session token). Quote contents are **never** accepted from the browser. The browser can submit only the quote id.
- At checkout, `revalidateQuote` re-runs the calculation against current prices:
  - If every line still resolves to the same price record and the hash matches: proceed.
  - If anything changed: the quote is marked `superseded`, the customer is shown the new quote and must confirm again. This prevents stale pricing during checkout and silent mismatches.
  - If expired: rejected with a prompt to requote.
- Quotes for logged-in customers also validate compatibility again (for example an add-on that requires a feature the customer no longer has).

## 8. Order snapshots and commercial integrity

1. On confirmation, `freezeQuoteIntoOrderSnapshot` copies product data, price record data, discount and tax details, and totals into `orders` and `order_line_items` (immutable).
2. The payment amount sent to the gateway is read from `orders.total_minor` only.
3. When Paystack reports success, the settlement function checks reference, currency and amount equality with the order before marking it paid (see [15-payments.md](15-payments.md)).
4. Later price changes never touch existing orders. Reports use snapshot data, so historic revenue is stable.
5. **Recurring and renewal prices:** subscriptions store the price record the customer agreed to. If an administrator publishes a higher renewal price, the system creates `price_change_notices` for affected subscriptions. Renewal at the new price proceeds only after the configured notice period and, where the policy requires, customer consent. The exact notice period, consent policy and grandfathering rules are open business decisions (see doc 20).

## 9. Consuming the engine across the platform

| Consumer | Use |
|----------|-----|
| ~~Marketing calculator~~ (removed by ADR-0009) | Was `createQuote` for anonymous visitors. Replaced by the staff quote tool (`createQuote` with a staff actor) and no public quotes at launch. |
| EDS website offer page (ADR-0009) | Public price endpoint: the advertised offer's price, renewal and recurring prices, read time; display only, never the full catalogue. |
| Order payment (was checkout) | `revalidateQuote`, `createOrderFromQuote`, then a payment link for that order. |
| Theme purchase | Premium theme is a `commercial_product` with category `premium_theme`, so the normal quote path applies. |
| Add-on purchase | Same quote path, with compatibility checks. |
| Renewal | Renewal quote generated from the subscription and product, using the renewal price and the consent state. |
| Admin order creation (assisted sale) | Same engine, staff actor, recorded in audit log. |
| Reports | Use order snapshots, not current prices. |
| Website Manager upsell cards | Display the current price via `getActivePrice`, labelled as indicative until a quote is created. |

## 10. Enforcing "no hardcoded prices"

Technical enforcement, in addition to code review:

1. A CI scan rejects currency symbols and amounts in application code and templates outside tests, seed scripts and documentation.
2. Currency formatting is centralised in a `Money` helper that accepts only integer minor units and a currency code.
3. Seed data may include the baseline package price (₦47,500) because it is **data entered through the same service** an administrator would use. Seed scripts are labelled and used for development and initial setup only. Production price entry is done in the admin interface.
4. Marketing copy that mentions a price (for example a campaign headline) must fetch it from the pricing service at render time (or from a cached view of it), never type it into content.

## 11. API sketch (internal)

| Endpoint or action | Input | Output |
|--------------------|-------|--------|
| `POST quote` | items (product key and quantity), currency, interval preference, optional discount code | Quote with itemisation and expiry |
| `GET quote/:id` | id | Current quote status and revalidation result |
| `POST order` | quote id | Order in `pending_payment` |
| `POST payments/initialize` | order id | Gateway authorisation URL and reference |
| Admin: `price.createDraft`, `price.submit`, `price.approve`, `price.publish`, `price.schedule`, `product.archive` | Admin-only, audit logged | |

## 12. Testing

- Property-based tests: totals equal the sum of lines, no negative totals, discounts never exceed the subtotal, rounding stable.
- Table-driven tests for each pricing model, tier boundaries, min and max quantities.
- Time-travel tests: scheduled price changes and promotions at boundaries (exactly at `effective_from` and `effective_to`).
- Concurrency test: an administrator publishes a new price during checkout, so the stale quote is detected.
- Security tests: tampering with amounts, price ids and quantities in browser requests has no effect.
- Snapshot immutability test: update the price after an order, then confirm the order and invoice are unchanged.
