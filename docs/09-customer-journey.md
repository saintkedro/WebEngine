# 09. Customer Journey

**Status:** Approved planning baseline, amended by [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md) (21 December 2026). This document covers two audiences: the **business customer** (client) who buys and manages a website, and the **visitor** who uses a customer's website. Both journeys matter commercially.

**What ADR-0009 changed:** clients no longer create their own account or build a quote and check out in the engine. They discover the offer on the EDS website, request a quote (or talk to EDS), receive an EDS-issued quote and a payment link for their order, and are **invited** to the Website Manager when EDS provisions their business. Custom website clients follow their own journey (section 1.4) through the same engine.

## 1. Business customer journey: launch package (purchase to handover)

```mermaid
journey
  title EDS Business Launch customer journey
  section Discover
    Visit the EDS website offer page: 5: Customer
    See offer and industry examples: 4: Customer
    Browse and preview themes in the showcase: 5: Customer
  section Decide
    Request a quote or contact EDS: 4: Customer
    Receive itemised quotation from EDS: 4: Customer, EDS
  section Purchase
    Pay the order through its payment link: 3: Customer
    Receive receipt and confirmation: 5: Customer, EDS
    Accept invitation to the Website Manager: 4: Customer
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
    Handover checklist and export shown: 4: Customer, EDS
  section Operate
    Update content in Website Manager: 4: Customer
    Receive and handle enquiries: 5: Customer
    Renew hosting and domain: 3: Customer
```

### 1.1 Stage detail

| Stage | Customer sees and does | System behaviour | Possible friction | Mitigation |
|-------|------------------------|------------------|-------------------|------------|
| Discover | The EDS website's offer page with the campaign message, offer description, examples per industry; the engine's theme showcase | The EDS website reads the offer's price and its renewal and recurring prices from the engine's public price endpoint; no price is typed into the EDS website, and if the call fails it shows "Contact us". When the offer ends, the page shows "offer ended". | Distrust of online-only service. | Real examples, clear inclusions, visible contact options, honest delivery timelines. |
| Decide | Requests a quote (form on the EDS website, which can tick what they need without showing prices, or WhatsApp or call); chooses industry and theme with EDS; receives an itemised quote. There is no public calculator (ADR-0009) | Quote request becomes a lead in the engine. Staff run `createQuote` with compatibility checks. Quote valid for a stated period. | Surprise costs; slow response to the request. | Totals show due-now, renewals and recurring charges separately, with the renewal price visible before payment. Lead SLA visible to staff. |
| Purchase | Accepts the quote, pays the order through its payment link (Paystack hosted page) | Order with snapshots. Server-initialised transaction. Return page shows "confirming payment" until backend verification. Verified payment marks the project Funded and starts provisioning. | Payment failures, abandoned payments, slow bank transfers. | Clear retry path, pending state, reconciliation job, email once verified. |
| Invitation | Receives an email invitation, sets a password or uses a magic link, and lands on a working starter website in the Website Manager | Provisioning created the business, starter website (blueprint and theme) and owner invitation. No public sign-up exists. | Invitation email not received or expired. | Outbox shows whether it was sent; staff can resend; WhatsApp support link. |
| Onboard | Guided steps: business details, WhatsApp number, hours, social links, products or services, logo and photos, preferred domain name, tone preferences | Saves progress per step. Validates uploads. Industry-specific questions. The project moves to the onboarding stage of its template. | Customers lack images or text. | Allow skip with placeholders. Optional paid professional content service (catalogue product). Draft suggestions from supplied facts only. |
| Build and review | Project timeline ("We are building your website"), preview link when ready, approve or request changes (a comment is required) | Generation, automated checks, human review if flagged. Customer approves AI-assisted content and key claims. Each approval records who, when and the preview checksum. | Waiting without feedback. | Timeline with expected stages and notifications. |
| Launch | Guided domain step (use a domain EDS registers, or connect an existing domain), clear DNS instructions, live status, handover checklist | DNS checks, SSL status, publication, notification. Handover checklist: deliverables, export available, domain status, client sign-off. | DNS is the hardest step for non-technical owners. | Step-by-step wizard, copy buttons, WhatsApp support link, assisted option handled by EDS operators. |
| Operate | Dashboard, content edit, enquiries, renewals, Export my website | Entitlement-gated features, publication workflow. Export is never entitlement-gated (ADR-0009). | Fear of breaking the site. | Draft and preview before publish, restore previous publication. |
| Renew | Reminder emails at set intervals, renewal quote and payment | Renewal quote respecting price-change notice policy. | Missed renewals, domain expiry. | Multiple reminders, grace policy, clear consequences, domain ownership documentation. |
| Leave (any time) | Downloads the website and takes the domain | Static bundle export (owner only, audited, expiring link); available for at least 90 days after a lapse and on request after that. Domain transfer per doc 14. | Fear of lock-in. | Export works without EDS; forms fall back to mailto and WhatsApp with a documented form action. |

### 1.2 Customer states (high level)

*Amended by ADR-0009:* the earlier diagram began `Prospect --> Registered: creates account --> QuoteIssued`. The client now becomes a lead, is quoted by EDS and is invited after payment. These client-facing states are labels over the project's workflow template stages (doc 10).

```mermaid
stateDiagram-v2
  [*] --> Prospect
  Prospect --> Lead: requests a quote
  Lead --> QuoteIssued: EDS issues quote
  QuoteIssued --> PendingPayment: quote accepted, order created
  PendingPayment --> Paid: payment verified
  PendingPayment --> Abandoned: expires
  Paid --> Invited: business provisioned, owner invited
  Invited --> Onboarding: invitation accepted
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
5. **First sign-in.** The invitation leads to a working starter website, never an empty dashboard (ADR-0009).

### 1.4 Custom website client journey (ADR-0009)

Custom websites run through the same engine using the `custom_website` workflow template and, by default, a bespoke Exclusive theme. Bespoke-code websites and apps use the same stages but are delivered to the client's own repository, with a project portal instead of the full Website Manager.

| Stage | Client sees and does | System behaviour |
|-------|----------------------|------------------|
| Lead and discovery | Contacts EDS; discovery call | Lead and project created; accountable staff owner assigned |
| Proposal | Receives a proposal with custom lines and a payment schedule (deposit and milestones) | Quote with custom lines; "engine or code" decision recorded against the checklist (D-51) |
| Accepted and deposit | Accepts the proposal; pays the deposit through its payment link; is invited to the dashboard | Project Funded only on verified deposit; provisioning creates the business and owner invitation (and a starter website when built on the engine) |
| Design and design approval | Reviews the design (link or preview) in the dashboard; approves or requests changes | Approval records the exact version; may trigger the next milestone invoice |
| Build, internal review, client review | Follows the timeline; reviews the staging preview; requests changes | Out-of-scope requests become priced change requests |
| Launch, delivered, care | Site published (or code delivered to the client's repository); handover checklist; optional care plan | Same publication, export and domain rules as the launch package |

Client-visible labels come from the template, so the client sees plain stages ("Design", "Your review", "Launch") rather than internal states.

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
| Operator | Opens the project queue sorted by SLA and risk (ADR-0009; was the production queue). Works assigned tasks, reviews flagged sites, fixes content issues or requests customer changes, approves images, completes domain steps, publishes. |
| Project owner | Accountable for a project: converts leads to quotes, provisions the business, watches stage SLAs, records offline approvals with evidence, runs the handover checklist. |
| Support agent | Triage tickets, view customer site in read-only mode or time-bound impersonation, answer from templates, escalate. |
| Administrator | Reviews dashboards, updates themes and prices through approval flow, watches expiring domains and failed payments. |

## 4. Metrics that map to the journey

| Stage | Metric |
|-------|--------|
| Discover to Decide | Offer page visitors to quote requests (measured on the EDS website), lead response time |
| Decide to Purchase | Quote to order rate, payment success rate, abandoned payment rate, invitation acceptance rate |
| Onboard | Onboarding completion rate, median time to complete, drop-off step |
| Build and review | Time in each workflow stage, first-pass quality check rate, number of change requests |
| Launch | Time from payment to published, domain connection success rate |
| Operate | Weekly active editors, enquiries per site, publish frequency |
| Renew | Renewal rate, expiring domain recovery rate |

Measurement is privacy-conscious (see doc 16). Targets are set after pilot data exists.
