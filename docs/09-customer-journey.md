# 09. Customer Journey

**Status:** Proposal. This document covers two audiences: the **business customer** who buys and manages a website, and the **visitor** who uses a customer's website. Both journeys matter commercially.

## 1. Business customer journey (purchase to handover)

```mermaid
journey
  title EDS Business Launch customer journey
  section Discover
    Visit everydaydigital.ng: 5: Customer
    See offer and industry examples: 4: Customer
    Use the pricing calculator: 4: Customer
  section Decide
    Browse and preview themes: 5: Customer
    Receive itemised quotation: 4: Customer
  section Purchase
    Create account: 3: Customer
    Pay through Paystack: 3: Customer
    Receive receipt and confirmation: 5: Customer, EDS
  section Onboard
    Enter business information: 4: Customer
    Upload logo and images: 3: Customer
    Review suggested content: 4: Customer
  section Build and review
    Site generated and checked: 4: EDS
    Customer previews and approves: 5: Customer
  section Launch
    Connect or confirm domain: 2: Customer, EDS
    Website published: 5: Customer, EDS
  section Operate
    Update content in Website Manager: 4: Customer
    Receive and handle enquiries: 5: Customer
    Renew hosting and domain: 3: Customer
```

### 1.1 Stage detail

| Stage | Customer sees and does | System behaviour | Possible friction | Mitigation |
|-------|------------------------|------------------|-------------------|------------|
| Discover | Marketing site with the campaign message, offer description, examples per industry, calculator | Prices read from the pricing service. Anonymous quote session. | Distrust of online-only service. | Real examples, clear inclusions, visible contact options, honest delivery timelines. |
| Decide | Chooses industry and theme (preview with sample content), toggles add-ons, sees itemised quote | `createQuote` with compatibility checks. Quote valid for a stated period. | Surprise costs. | Totals show due-now, renewals and recurring charges separately, with the renewal price visible before payment. |
| Purchase | Registers (phone or email), confirms quote, pays via Paystack hosted page | Order with snapshots. Server-initialised transaction. Return page shows "confirming payment" until backend verification. | Payment failures, abandoned payments, slow bank transfers. | Clear retry path, pending state, reconciliation job, email once verified. |
| Onboard | Guided steps: business details, WhatsApp number, hours, social links, products or services, logo and photos, preferred domain name, tone preferences | Saves progress per step. Validates uploads. Industry-specific questions. Production job moves to `onboarding_in_progress`. | Customers lack images or text. | Allow skip with placeholders. Optional paid professional content service (catalogue product). Draft suggestions from supplied facts only. |
| Build and review | Status page ("We are building your website"), preview link when ready, approve or request changes | Generation, automated checks, human review if flagged. Customer approves AI-assisted content and key claims. | Waiting without feedback. | Timeline with expected stages and notifications. |
| Launch | Guided domain step (use a domain EDS registers, or connect an existing domain), clear DNS instructions, live status | DNS checks, SSL status, publication, notification. | DNS is the hardest step for non-technical owners. | Step-by-step wizard, copy buttons, WhatsApp support link, assisted option handled by EDS operators. |
| Operate | Dashboard, content edit, enquiries, renewals | Entitlement-gated features, publication workflow. | Fear of breaking the site. | Draft and preview before publish, restore previous publication. |
| Renew | Reminder emails at set intervals, renewal quote and payment | Renewal quote respecting price-change notice policy. | Missed renewals, domain expiry. | Multiple reminders, grace policy, clear consequences, domain ownership documentation. |

### 1.2 Customer states (high level)

```mermaid
stateDiagram-v2
  [*] --> Prospect
  Prospect --> Registered: creates account
  Registered --> QuoteIssued: accepts quote
  QuoteIssued --> PendingPayment: order created
  PendingPayment --> Paid: payment verified
  PendingPayment --> Abandoned: expires
  Paid --> Onboarding
  Onboarding --> InProduction: content submitted
  InProduction --> AwaitingApproval
  AwaitingApproval --> InProduction: changes requested
  AwaitingApproval --> AwaitingDomain: approved
  AwaitingDomain --> Live: domain verified and published
  Live --> Renewing: renewal due
  Renewing --> Live: paid
  Renewing --> Lapsed: unpaid after grace
  Lapsed --> Live: renewed
  Lapsed --> Closed: policy end
```

### 1.3 Moments that need extra care

1. **First five minutes after payment.** The customer must immediately see what happens next. The confirmation page and email list next steps and approximate durations (durations to be set after pilot measurement, not promised before).
2. **Domain handover.** The customer is told in plain language who registered the domain, that they own it (or have documented beneficial control), and how to take it elsewhere (see doc 14).
3. **First enquiry.** The customer should receive the first enquiry by email and WhatsApp-friendly details, so the site proves its value quickly.
4. **First edit.** Guided tour of "change a photo" and "update my hours".

## 2. Visitor journeys (customer's website)

Industry-specific conversion journeys. **[Confirmed]** the brief requires industry-specific structures and conversion journeys instead of one generic layout.

| Industry | Visitor goal | Journey | Conversion event stored |
|----------|--------------|---------|-------------------------|
| Retail and Fashion | Find and buy or ask about an item | Home (promotion and featured items) to Category page to Item card with "Order on WhatsApp" prefilled message (item name, optional size notes) or Product enquiry form | `enquiries` type `product`; WhatsApp click (privacy-conscious event) |
| Restaurants and Food | See the menu, find location, reserve or order | Home (hours, location, specials) to Menu to Reservation form or "Call" or "Order on WhatsApp" | `enquiries` type `reservation` or `order_enquiry` |
| Real Estate | Find a property and talk to an agent | Home (featured properties) to Listings with category filter to Property detail with images and agent card to Property enquiry form or WhatsApp agent | `enquiries` type `property` with listing id |
| Professional Services | Trust the professional and request a consultation | Home to Services to Team and credentials (client-supplied) to Consultation form | `enquiries` type `consultation` |
| Schools and Education | Understand the school and start an admission | Home to Programmes to Admissions steps to Enquiry or "Apply" call to action (links to the school's own application process or an enquiry form) | `enquiries` type `admission` |
| Hotels and Hospitality | See rooms and enquire about a stay | Home (offers) to Rooms with amenities and gallery to Booking enquiry form (dates, guests) or WhatsApp | `enquiries` type `room_booking` |

**Booking and reservations in the base package are enquiries**, not live availability or payment. Online booking and payment are add-ons (booking system and payment integration), enforced by entitlements.

### Marketing landing page journey

The separate landing page serves one objective: one headline, one offer, proof from client-supplied material, one call to action (form, WhatsApp, call). It receives traffic from social media, ads or messages. Its form type and destination are set by the customer in the landing page editor. Conversion events are attributed to the landing page so customers and EDS reports can compare it with standard pages.

### Visitor experience principles

1. Fast on mobile data: small pages, optimised images, no third-party fonts or heavy scripts.
2. One obvious action on each screen (call, WhatsApp, enquire).
3. Enquiry forms ask for the minimum, display a privacy notice and consent text, and confirm submission clearly.
4. Spam protection (honeypot, rate limit, optional challenge) that does not block genuine users.
5. Accessible: keyboard focus, contrast, labels, alt text prompts in the Website Manager.

## 3. Staff journeys (summary)

| Persona | Typical day |
|---------|-------------|
| Operator | Opens the production queue sorted by SLA and risk. Reviews flagged sites, fixes content issues or requests customer changes, completes domain steps, publishes. |
| Support agent | Triage tickets, view customer site in read-only mode or time-bound impersonation, answer from templates, escalate. |
| Administrator | Reviews dashboards, updates themes and prices through approval flow, watches expiring domains and failed payments. |

## 4. Metrics that map to the journey

| Stage | Metric |
|-------|--------|
| Discover to Decide | Visitors to calculator starts, calculator completions |
| Decide to Purchase | Quote to order rate, payment success rate, abandoned payment rate |
| Onboard | Onboarding completion rate, median time to complete, drop-off step |
| Build and review | Time in each production state, first-pass quality check rate, number of change requests |
| Launch | Time from payment to published, domain connection success rate |
| Operate | Weekly active editors, enquiries per site, publish frequency |
| Renew | Renewal rate, expiring domain recovery rate |

Measurement is privacy-conscious (see doc 16). Targets are set after pilot data exists.
