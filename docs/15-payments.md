# 15. Payment Integration Architecture

**Status:** Proposal. **[Confirmed]** Evaluate Paystack as the initial Nigerian gateway. Payments must support one-time payments, add-ons, themes, annual renewals, subscriptions where supported, verification, webhooks, transaction records, receipts and refunds. Paid features must never be activated from a frontend success message. Gateway charges are separate from EDS service prices unless explicitly configured.

Paystack facts below come from Paystack's public pricing and developer documentation read on 20 December 2026. Implementation details (field names, endpoints, headers) must be re-confirmed against the current documentation when the integration is built.

## 1. Evaluation of Paystack

| Question | Answer |
|----------|--------|
| What do we recommend? | Paystack as the first gateway, accessed only through an `integrations/paystack` package behind a `PaymentGateway` interface. Hosted checkout (redirect or inline pop-up that only collects payment) so EDS does not handle card data. |
| Why? | Designed for Nigerian merchants, local card, bank transfer, USSD and direct debit channels (per Paystack pricing page), documented transaction verification and webhooks, plans and subscriptions API, refunds. |
| Published fees | Local transactions 1.5% + ₦100, with the ₦100 waived under ₦2,500 and the fee capped at ₦2,000. International cards 3.9% + ₦100. Direct debit 0.5% capped at ₦1,000. Sources: [paystack.com/pricing](https://paystack.com/pricing), [transactions pricing](https://support.paystack.com/en/articles/2130306). |
| Worked example (illustrative, using the initial baseline) | A ₦47,500 local card payment would incur 1.5% × 47,500 = ₦712.50 plus ₦100 = ₦812.50 in gateway fees. EDS receives the remainder unless fees are passed on. This is for planning only. Actual fee treatment (including VAT on fees or settlement timing) must be confirmed with Paystack. |
| Alternatives | Flutterwave (comparable, keep the adapter interface so it can be added as backup). Direct bank transfer with manual reconciliation (not viable at volume without automation, but should be supported as a fallback with admin confirmation, **clearly labelled**). Stripe (not assumed available for Nigerian businesses). |
| Requirements | Registered Paystack business with live keys, KYC completion, webhook URL on HTTPS, settlement bank account. |
| Risks | Gateway downtime, webhook delays, subscription behaviour limits (see section 8), dispute handling, fee changes, concentration on one provider. |

## 2. Principles

1. **The server decides the amount.** The initialisation request uses `orders.total_minor` read from the database. The browser sends only an order id.
2. **The server verifies the outcome.** Success is established by webhook and/or the verify API, never by a redirect or client message.
3. **Idempotency everywhere.** Webhooks can be delivered more than once or out of order.
4. **Money matches.** Reference, currency and amount must equal the order before settlement.
5. **Secrets stay on the server.** Secret keys exist only in server environment variables. Public keys may be used in the browser if inline checkout is chosen.
6. **No card data.** EDS never stores PANs, CVV or full card details.

## 3. Payment lifecycle

```mermaid
stateDiagram-v2
  [*] --> initiated: order created and transaction initialised
  initiated --> pending: customer redirected
  pending --> succeeded: verified (amount, currency, reference match)
  pending --> failed: gateway reports failure
  pending --> abandoned: no result within expiry window
  succeeded --> reversed: chargeback or reversal
  failed --> initiated: customer retries (new reference)
  abandoned --> initiated: customer retries
```

Order status moves `pending_payment` to `paid` only with `payments.status = succeeded`. A new attempt uses a **new payment reference** for the same order. The order is never paid twice (unique constraint and logic reject a second success, and an administrator is alerted for refunding duplicates).

## 4. Detailed flows

### 4.1 Initial purchase

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as EDS server
  participant DB as Database
  participant PS as Paystack
  participant WH as Webhook endpoint
  participant JOB as Job queue

  B->>S: Pay for order (order id)
  S->>DB: Load order, check owner, status pending_payment, quote still valid
  S->>DB: Create payment row (reference, amount from order)
  S->>PS: Initialize transaction (amount, email, reference, metadata)
  PS-->>S: authorization_url
  S-->>B: Redirect to authorization_url
  B->>PS: Customer pays
  PS-->>B: Redirect to callback URL (reference)
  B->>S: GET callback with reference
  S->>PS: Verify transaction by reference
  S->>DB: Settle if matches, else show pending or failure
  PS->>WH: charge.success event (signed)
  WH->>WH: Verify signature, insert payment_events (idempotent)
  WH->>PS: Verify transaction by reference (belt and braces)
  WH->>DB: Settle (idempotent)
  WH->>JOB: Enqueue provisioning
```

The callback page may call the verify API to give the customer a fast result, but it uses the **same settlement function** as the webhook. If the settlement function has already run, it returns the existing result. If neither has confirmed, the page shows "We are confirming your payment" with polling.

### 4.2 Settlement function (single place that marks money as received)

```text
settle(reference):
  payment = load payment by provider_reference (lock row)
  if payment.status == succeeded: return existing result   // idempotent
  result = gateway.verify(reference)
  require result.status == "success"
  require result.currency == order.currency
  require result.amount == order.total_minor                // kobo equality, exact
  require result.reference == payment.provider_reference
  within a transaction:
     payment: status=succeeded, paid_at, verified_at, gateway_fee, raw response
     order: status=paid
     enqueue provisioning job (idempotency key = payment id)
  on any mismatch: payment.status=failed or flagged, alert staff, no entitlements
```

### 4.3 Webhook endpoint

| Requirement | Design |
|-------------|--------|
| Authenticity | Verify the signature header against the **raw request body** using the secret key and the algorithm Paystack documents (HMAC SHA-512 at the time of writing, confirm at implementation). Constant-time comparison. Reject and log failures with `signature_valid = false`. Optionally restrict source IPs if Paystack publishes a list and it is stable |
| Raw body | Route handler reads raw text before JSON parsing so the signature check is exact |
| Idempotency | Insert into `payment_events` with unique `(provider, event_id)` or a derived hash. Duplicates return 200 without reprocessing |
| Fast response | Persist then return 200 quickly. Do heavy work in jobs. Respond non-2xx only for transient failure so the provider retries |
| Verification | Do not trust the event body alone for settlement. Verify by reference through the API, as in the settlement function |
| Ordering | Handle `charge.success`, `charge.failed` (if used), `refund.processed`, subscription events (`subscription.create`, `invoice.create`, `invoice.payment_failed`, `subscription.disable`, as supported), `transfer` events not used. Unknown events stored and ignored |
| Replay and recovery | Admin can replay a stored event. A reconciliation job lists pending payments older than a threshold and verifies them directly |
| Rate limiting and size limits | Applied at the edge |

### 4.4 Reconciliation job

Runs every few minutes for payments in `pending` older than a short threshold and daily for a broader sweep. Compares local state with Paystack (verify by reference, and optionally the transactions list for a date range). Anomalies (paid at Paystack but not locally, local success without gateway confirmation, amount mismatches, duplicate payments for one order) create alerts and an admin reconciliation work item. This job is the safety net for webhook loss.

## 5. Specific payment types

| Type | Approach |
|------|----------|
| Flagship package | One order with included items at zero charge and recurring/renewal lines described in the quote. Payment covers the due-now total |
| Add-on purchase | Standard order and settlement. Entitlements granted after settlement (doc 13) |
| Theme purchase | Standard order. Grants `theme:<key>` entitlement |
| Domain and hosting renewal | Renewal order generated from the quote engine, paid by customer on demand, or via subscription authorisation (section 8) |
| Assisted sale by staff | Staff create order on behalf of customer. Customer still pays through Paystack link. Manual bank transfer allowed only through a **recorded, approved** manual payment (see below) |
| Manual bank transfer (fallback) | Customer transfers to a stated EDS account with a reference, staff confirm against the bank statement and record it as a `manual` payment with evidence. Four-eyes approval above a threshold. Entitlements activate only after staff confirmation, never automatically. Labelled in UI and reports |

## 6. Refunds

| Step | Detail |
|------|--------|
| Request | Admin creates refund request on a payment (amount up to remaining refundable amount, reason, entitlement action) |
| Approval | Two-person approval above a configurable amount |
| Execution | Call the gateway refund API where supported for the channel and status, store refund id and status |
| Webhook | Update status when the gateway reports completion or failure |
| Effects | Order status updated (`partially_refunded` or `refunded`), entitlements revoked or flagged per `entitlement_action`, credit note document issued, customer notified |
| Limits | Refund eligibility depends on gateway support, time since payment and channel. The UI shows what is possible and records manual refunds (for example by bank transfer) as separate tracked items |
| Policy | Refund and cancellation policy (windows, partial refunds when work is already done, theme and domain costs not recoverable) is an **open business decision** |

## 7. Receipts and invoices

- A receipt document is generated after settlement from the **order snapshot** (not from current prices): EDS details, customer details, order number, line items, discounts, taxes, total paid, payment channel (masked reference), date.
- Invoice and credit-note numbering is sequential and gap-aware (details depend on tax and legal requirements, an open decision). Documents are stored (PDF) and downloadable from manager and admin, emailed to the customer.
- Tax or VAT presentation (inclusive or exclusive), tax identification numbers and e-invoicing obligations are **not assumed** and must be confirmed by EDS's accountant.

## 8. Renewals and subscriptions

### 8.1 What Paystack documents

- Subscriptions API supports plans (name, interval, amount) with intervals including monthly, quarterly, biannually and annually, and supports **card and direct debit (Nigeria) only**. Subscriptions are created by a plan code attached to a transaction or by the create-subscription API using an existing authorisation.
- The documentation states that **failed subscription charges are not retried**. Therefore EDS must run its own failure handling.
- The `invoice_limit` option can bound the number of charges.
- Per the documentation, using a plan code on initialisation overrides the transaction amount with the plan amount.

### 8.2 Recommended approach

| Option | Description | Assessment |
|--------|-------------|------------|
| A. Renewal by invoice and payment link | EDS generates a renewal quote before expiry and sends a payment link. Customer pays through the normal checkout | Simple, consent is explicit each time, fully compatible with the pricing engine and price-change notices, lower collection rate than auto-debit. **Recommended for the pilot** |
| B. Paystack subscription plans | Plan per renewal product and price. Customer authorises a card or direct debit on first payment. Paystack charges at each interval | Better collection, but the price lives in a gateway plan, so price changes require creating new plans and moving subscribers (with consent), and the amount in the plan must match the EDS price record. Failed charge handling is on EDS. **Recommended as Phase 6 enhancement after validating cost and customer acceptance** |
| C. Charge stored authorisation on demand (recurring charges API) | EDS decides when and how much to charge using the saved authorisation | Most flexible and keeps EDS price logic in control. Needs explicit customer consent, strong audit, compliance review. Evaluate after pilot |

Decision needed (doc 20): approach for 2027. The system is designed so that either path produces the same `orders`, `payments` and entitlement renewals.

### 8.3 Price changes for renewals

Before charging any renewal at a price different from the one the customer previously agreed to: send a notice (`price_change_notices`), wait the configured notice period, and obtain consent where the policy requires it. For Paystack plans, cancel and recreate the subscription on the new plan only after consent. Documentation of consent (timestamp, text version, user) is stored.

### 8.4 Failure handling and dunning

1. Charge fails: mark subscription `past_due`, record event, email customer immediately with a payment link.
2. Scheduled reminders at configured intervals while within the grace period.
3. After the grace period, apply the configured expiry behaviour (doc 13 section 4). Domain ownership and data export are unaffected.
4. Operators see a dunning dashboard.

## 9. Gateway charges versus EDS prices

- EDS price records are the customer-facing prices. Gateway fees are recorded on the payment as `gateway_fee_minor` (from the gateway response where provided) for **financial reporting**, not added to the order.
- A fee rule with `passed_to_customer = true` can add a visible fee line to quotes if administrators choose, with the reason displayed. Default is off.
- Paystack offers an option to pass fees to the customer (per its support article). If used, it changes the amount the customer pays relative to the order total. In that case the verification check must compare against the **configured expected gateway amount**, not blindly the order total. **Decision:** keep the gateway option off and use EDS fee rules instead, so the amount check stays exact.

## 10. Security of the payment surface

| Risk | Control |
|------|---------|
| Amount tampering | Amount only from the database |
| Replay of success redirects | Redirect is untrusted, always verify |
| Forged webhooks | Signature verification, raw body, idempotency |
| Duplicate payments | Unique order-payment rules, detection, admin alert |
| Key leakage | Server-only environment variables, rotation procedure, secret scanning in CI |
| Insider fraud | Roles, four-eyes on refunds and manual payments, audit log |
| Fraud and abuse | Rate limits on checkout, account and email verification, velocity checks, use Paystack fraud signals where available |
| PII in logs | Do not log full payloads in application logs. Raw payloads stored in a restricted table |
| Test and live mix-up | Distinct environments and keys. Prominent "test mode" banner. Startup check that live keys are only present in production |

## 11. Test plan

1. Contract tests against Paystack test mode for initialise, verify, webhook, refund (as supported).
2. Unit tests for the settlement function with mismatched amount, currency, reference and duplicate calls.
3. Webhook tests: bad signature, missing signature, replay, out-of-order events, unknown events.
4. Browser-tamper tests: attempting to change amount, order id or currency.
5. Reconciliation tests: simulate lost webhook.
6. Load test: burst of simultaneous payments during a campaign to test queue and database behaviour.
7. Failure drills: gateway timeout during initialise, during verify.
8. Prototype labelling: test mode flows show a visible banner and never grant production-labelled status.
