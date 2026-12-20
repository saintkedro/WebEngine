# 01. Product Requirements Document

**Product:** EDS Business Launch Engine
**Owner:** Everyday Digital Services (EDS), everydaydigital.ng
**Status:** Draft for review (Phase 1 planning, no implementation started)
**Last updated:** 20 December 2026

## How to read this document

Every statement is labelled with one of three tags so that confirmed requirements are never confused with proposals.

- **[Confirmed]** is stated in the EDS master project instruction or in a decision recorded by the product owner.
- **[Assumption]** is a working assumption used to keep planning moving. It must be validated or replaced.
- **[Proposal]** is a recommendation from this planning team. It is not yet agreed.

Anything that cannot be known yet is listed in [20-open-decisions.md](20-open-decisions.md) rather than guessed.

---

## 1. Purpose and positioning

**[Confirmed]** The EDS Business Launch Engine is an internal website production and customer management engine, with customer-facing self-service capabilities. It exists so that EDS can help small businesses establish a professional online presence at volume.

**[Confirmed]** 2027 target: 20,000 businesses with published websites.

**[Confirmed]** Core positioning: "Every business deserves a professional online presence." Proposed campaign message: "Your Business. Your Website. Your Digital Future."

### Product boundary

**[Confirmed]** This is not an unrestricted public website-building SaaS. EDS controls the production framework, approved themes, infrastructure, integrations and commercial offerings. Customers manage their own business content through a simple dashboard.

The practical consequences of that boundary, which every later design decision must respect:

| In scope | Out of scope |
|----------|--------------|
| Customers sign up, buy a package, and manage content inside EDS-defined structures | Free-form drag-and-drop page builders |
| Customers pick from the EDS theme catalogue | Customers uploading arbitrary themes or code |
| Customers change approved colours, fonts, logo, imagery, section visibility | Unrestricted CSS, HTML or script injection |
| EDS-reviewed integrations (WhatsApp, social links, later payments/booking) | Third-party plugin marketplaces |
| EDS operators review, publish and support sites | Fully unattended publication of unreviewed sites for every order (see risk R-07) |

---

## 2. Personas

| Persona | Description | Primary needs |
|---------|-------------|----------------|
| Business owner | Small business owner with limited technical knowledge, usually on a phone. | Get online fast, edit text and photos, see enquiries, understand renewals. |
| Business staff | Employee invited by the owner (needs the Multiple staff accounts add-on beyond the owner login). | Limited editing and enquiry handling. |
| EDS operator | EDS production staff. | Process orders at volume, run quality checks, assist with domains, publish. |
| EDS support agent | EDS customer support. | Resolve tickets, view (not edit) customer sites, see order status. |
| EDS administrator | Commercial and platform owner. | Pricing, themes, add-ons, reporting, staff access, policy. |
| EDS super administrator | Highest privilege. | Role management, price approvals, security settings. |

**[Assumption]** Most customers will use a mobile phone as their main device. Mobile-first design is a hard requirement (it is [Confirmed] in the brief as a design principle).

---

## 3. Commercial model

### 3.1 Flagship offer

**[Confirmed]** EDS Business Launch Package, initial commercial baseline price of ₦47,500. The price is seed data only. It must be stored in the central pricing engine and never hardcoded (see section 4.2 and [08-pricing-engine.md](08-pricing-engine.md)).

The package contains:

1. Professionally designed five-page business website.
2. One separate product or service marketing landing page (not counted among the five pages).
3. One year of eligible domain registration.
4. One year of website hosting.
5. Mobile-responsive design.
6. Business information and branding.
7. Products and services showcase.
8. WhatsApp contact integration.
9. Social media integration.
10. Contact and enquiry section.
11. Basic SEO configuration.
12. SSL security.
13. Website publication.
14. Access to the customer Website Manager.
15. Access to selected free (Essential) themes.
16. Basic website content management.

**[Confirmed]** The five standard pages are configurable by industry. Suggested defaults: Home, About, Products or Services, Gallery/Portfolio/industry page, Contact.

### 3.2 Additional revenue streams

**[Confirmed]** All of the following must appear in the central commercial catalogue: initial website implementation, premium theme purchases, functional add-ons, additional pages, advanced marketing pages, online payment integration, booking and appointment functionality, online ordering, enhanced product catalogues, business email setup, advanced analytics, SEO services, professional content creation, custom design and development, hosting and domain renewals, maintenance and support services.

### 3.3 Support entitlements

**[Confirmed]** Unlimited human support is not promised in the base package. Support entitlements are configurable through the commercial system.

---

## 4. Functional requirements

Requirement IDs are stable so that milestones, tests and risks can reference them.

### 4.1 Platform foundation (FR-PLAT)

| ID | Requirement | Tag |
|----|-------------|-----|
| FR-PLAT-01 | Thousands of independent business tenants share one platform with strict isolation. | Confirmed |
| FR-PLAT-02 | Role-based access control for customers and EDS staff, enforced server-side. | Confirmed |
| FR-PLAT-03 | Audit log for sensitive actions (pricing, publication, impersonation, refunds, role changes). | Confirmed |
| FR-PLAT-04 | One shared design system for the public marketing site, customer dashboard and EDS administration. | Confirmed |
| FR-PLAT-05 | Customer data export and deletion workflows. | Confirmed |

### 4.2 Central pricing and commercial rules (FR-PRC)

**[Confirmed]** This is a mandatory core architectural requirement.

| ID | Requirement |
|----|-------------|
| FR-PRC-01 | No commercial price is hardcoded in frontend, backend logic, templates, checkout or modules. |
| FR-PRC-02 | Administrators manage products, services, prices, promotions, discounts, taxes, fees, billing intervals, currencies and scheduled changes in "Pricing & Commercial Settings", without a code change. |
| FR-PRC-03 | Product definitions are separate from price records. Price records are versioned with effective and expiry dates, publication status, creator and updater. |
| FR-PRC-04 | The calculator retrieves active prices from the pricing service and returns an itemised quotation (one-time, recurring, renewal, discounts, charges, total). |
| FR-PRC-05 | The backend recomputes every quote and order. Browser-submitted prices are never trusted. |
| FR-PRC-06 | Confirmed orders keep immutable price snapshots. Later price changes never alter existing orders. |
| FR-PRC-07 | Subscription price changes follow defined notice and consent policies. |
| FR-PRC-08 | Quotations have a validity period. Stale quotes are rejected at checkout. |
| FR-PRC-09 | Price changes are audited and can require approval by a second administrator. |
| FR-PRC-10 | Payment amounts must equal verified backend calculations. |
| FR-PRC-11 | Gateway transaction charges are separate from EDS service prices unless an administrator explicitly configures otherwise. |

Required pricing categories (16, **[Confirmed]**): core website packages; premium themes; additional pages; additional marketing landing pages; payment integrations; booking systems; online ordering; product catalogue enhancements; business email services; hosting; domain registration; domain renewal; maintenance; professional services; integrations; future commercial products.

### 4.3 Themes (FR-THM)

| ID | Requirement | Tag |
|----|-------------|-----|
| FR-THM-01 | Theme catalogue to browse, preview, select, purchase and switch compatible themes. | Confirmed |
| FR-THM-02 | Three commercial classes: Essential (included), Premium (paid), Exclusive (higher value, may include customisation). | Confirmed |
| FR-THM-03 | At least three themes per industry across six industries, subject to design quality. Mixed free and premium. | Confirmed |
| FR-THM-04 | Themes are reusable design systems, not independent websites. Content is separate from presentation. | Confirmed |
| FR-THM-05 | Switching themes never deletes or corrupts business information, products, services, images, enquiries, settings or landing page content. | Confirmed |
| FR-THM-06 | Compatibility reporting and a migration mechanism for theme switching. | Confirmed |
| FR-THM-07 | Preview before applying. The published website remains unchanged until the new theme is confirmed and published. | Confirmed |
| FR-THM-08 | Customisation limited to approved settings: logo, brand colours within theme options, typography options, selected images, homepage sections, display preferences. | Confirmed |
| FR-THM-09 | Theme prices come from the central pricing engine. | Confirmed |

Initial industries (**[Confirmed]**): Retail and Fashion; Restaurants and Food; Real Estate; Professional Services; Schools and Education; Hotels and Hospitality.

### 4.4 Customer Website Manager (FR-MGR)

**[Confirmed]** Name: EDS Website Manager. Secure, mobile-friendly, usable by a non-technical owner.

| ID | Capability |
|----|------------|
| FR-MGR-01 | Dashboard: business name, address, publication status, theme, preview, page count, landing page status, hosting status, domain expiry, subscription and renewal status, recent enquiries, support information. |
| FR-MGR-02 | Business profile: name, description, logo, contact details, WhatsApp number, address, opening hours, social links. |
| FR-MGR-03 | Website content: edit text, upload and replace images, edit page sections, manage gallery, update testimonials, preview, publish. |
| FR-MGR-04 | Products and services: add, edit, delete, photos, descriptions, prices, categories, mark unavailable, service listings. Respect purchased limits. |
| FR-MGR-05 | Marketing landing page: headline, images, descriptions, calls to action, contact destination, offer information, preview and publish. |
| FR-MGR-06 | Enquiries: list, detail, status (new, contacted, completed), email notification, export of appropriate records. |
| FR-MGR-07 | Website administration: preview, view published site, manage themes, domain status, hosting status, support requests, purchased add-ons, renewal dates, upgrade requests. |

### 4.5 EDS Administration (FR-ADM)

**[Confirmed]** Separate from the customer Website Manager.

| ID | Capability |
|----|------------|
| FR-ADM-01 | Business management: search and filter, view profiles and sites, activate or suspend per policy, manage accounts, assign support staff, review activity. |
| FR-ADM-02 | Website management: review content, preview, publish or unpublish, assign or change themes, manage domains, monitor hosting, review deployment failures, request corrections, view history. |
| FR-ADM-03 | Theme administration: create themes, preview images, details, industries, free or premium status, pricing, publish or unpublish, versions, purchase review. |
| FR-ADM-04 | Orders and payments: view orders and payment status, verify records, breakdowns, refunds where supported, invoices and receipts, add-on tracking, customer transaction history. |
| FR-ADM-05 | Domain management: registered domains, registration and expiry dates, renewal status, costs, DNS configuration, connection errors, renewal notifications. |
| FR-ADM-06 | Analytics and reporting: businesses, published sites, paying customers, revenue, add-on and theme sales, renewals, acquisition, traffic, enquiries, conversion rates, support requests, infrastructure usage. |

### 4.6 Production engine (FR-PRD)

**[Confirmed]** The workflow is: registration, package selection, onboarding, information collection, content and image submission, payment verification, theme selection, configuration, generation, automated quality checks, human review where necessary, domain configuration, publication, customer notification, handover.

| ID | Requirement |
|----|-------------|
| FR-PRD-01 | Websites are generated from reusable components, templates, theme configuration and business content. No manual build of unrelated sites. |
| FR-PRD-02 | The design must handle high order volumes with queues, batch operator views and exception handling. |
| FR-PRD-03 | AI-assisted content is allowed only as draft. Customers review and approve important generated content before publication. |
| FR-PRD-04 | The system must not invent business information, prices, qualifications, testimonials, awards, accreditations or product claims. |

### 4.7 Add-ons and entitlements (FR-ADD)

| ID | Requirement |
|----|-------------|
| FR-ADD-01 | Administratively configurable add-on catalogue (list in the brief is a starting point). |
| FR-ADD-02 | Purchase flow: select, compatibility check, price, itemised quote, confirm, pay, backend verification, entitlement activation, notification. |
| FR-ADD-03 | Backend-enforced feature entitlements. Frontend visibility is never the access control. |
| FR-ADD-04 | One-time and recurring add-ons. |

### 4.8 Industry-specific generation (FR-IND)

**[Confirmed]** Each of the six industries has its own page structures, content types and conversion journey (details in [07-theme-architecture.md](07-theme-architecture.md) and [10-production-workflow.md](10-production-workflow.md)). Industries must not be forced into one generic layout.

| Industry | Supported content types and conversion paths |
|----------|---------------------------------------------|
| Retail and Fashion | Product showcases and categories, promotions, brand story, WhatsApp ordering, product enquiries. |
| Restaurants and Food | Menus, food galleries, opening hours, location, reservations, order enquiries, special offers. |
| Real Estate | Property listings, images, descriptions, categories, agent details, property enquiries, featured properties. |
| Professional Services | Service descriptions, professional profiles, team, portfolio, client-supplied credentials, consultation enquiries. |
| Schools and Education | School information, programmes, admissions, facilities, staff, enquiry forms, application calls to action. |
| Hotels and Hospitality | Rooms, amenities, galleries, location, booking enquiries, offers, contact information. |

### 4.9 Domains and hosting (FR-DOM)

| ID | Requirement | Tag |
|----|-------------|-----|
| FR-DOM-01 | Configurable domain options and prices. Extensions are not all priced the same. | Confirmed |
| FR-DOM-02 | Availability checks only where a provider integration permits. | Confirmed |
| FR-DOM-03 | Registration workflow, connection, DNS configuration, SSL status, dates, expiry tracking, reminders and renewal payments. | Confirmed |
| FR-DOM-04 | Customers retain ownership or documented beneficial control. EDS must not hold domains hostage. | Confirmed |
| FR-DOM-05 | Registrar integrations use documented APIs or controlled administrative workflows. No invented API capability. | Confirmed |
| FR-DOM-06 | Shared, scalable hosting. No separate hosting project or database per customer unless technically justified. | Confirmed |
| FR-DOM-07 | Custom domains are the primary publication path at launch. Platform subdomains serve preview and staging. | Confirmed (decision recorded 20 Dec 2026) |

### 4.10 Payments (FR-PAY)

| ID | Requirement |
|----|-------------|
| FR-PAY-01 | Paystack is evaluated as the initial Nigerian gateway. |
| FR-PAY-02 | Support one-time, add-on, theme, annual renewal and (where supported) subscription payments. |
| FR-PAY-03 | Payment verification and webhook processing on the backend. Features are never activated from a frontend success message. |
| FR-PAY-04 | Transaction records, receipts, refund workflows. |
| FR-PAY-05 | Order snapshots retain exact amounts and services purchased. |

### 4.11 Support and communication (FR-SUP)

Customer enquiries, support requests, categories, statuses, staff assignment, in-app and email notifications, website status notifications, renewal reminders, payment confirmations and publication notifications. Support entitlements are configurable.

---

## 5. Non-functional requirements

| ID | Requirement | Tag |
|----|-------------|-----|
| NFR-01 | Mobile-first, fast loading, accessible layouts, simple language. | Confirmed |
| NFR-02 | Tenant isolation at database and application level, tested for leakage. | Confirmed |
| NFR-03 | Server-side business logic and authorisation. | Confirmed |
| NFR-04 | Secrets only in environment variables, never committed. | Confirmed |
| NFR-05 | Observability: structured logs, error tracking, uptime and job monitoring. | Confirmed (principle) |
| NFR-06 | Automated tests for pricing, entitlements, payments, tenant isolation. | Confirmed (principle) |
| NFR-07 | Target public page performance for mobile users on typical Nigerian networks. Concrete service level objectives to be set after pilot measurement. | Proposal |
| NFR-08 | Platform UI should aim for WCAG 2.1 AA. Theme components inherit accessible base components. | Proposal |
| NFR-09 | Recovery point and recovery time objectives to be decided (see open decisions). | Open |

---

## 6. Phased scope

**[Proposal]** MVP for pilot (Phase 9):

1. Registration, quote, Paystack payment with backend verification.
2. Onboarding questionnaire and media upload.
3. Theme selection and preview from the Essential catalogue (plus Premium purchase if Phase 6 completes in time).
4. Generation of five pages plus one landing page.
5. Automated and human quality review.
6. Custom domain connection with DNS guidance (manual registration workflow acceptable).
7. Publication and handover.
8. Website Manager: profile, page content, products and services, landing page, enquiries, theme preview and switch.

Deferred beyond pilot: automated registrar API, online ordering and booking add-ons, subscription auto-renewal via Paystack, advanced analytics, multiple staff accounts, advanced reporting.

---

## 7. Success measures

| Measure | Proposed definition | Tag |
|---------|---------------------|-----|
| Published sites | Count of websites in published state | Confirmed target: 20,000 in 2027 |
| Time to publish | Payment verified to published | Proposal (target set after pilot) |
| Operator throughput | Sites processed per operator per day | Proposal |
| Tenant isolation | Zero cross-tenant leaks in test and production | Proposal |
| Price integrity | Zero orders where paid amount differs from verified quote | Proposal |
| Renewal rate | Paid renewals at first expiry | Proposal |

---

## 8. Assumptions register (product)

| ID | Assumption | Validation |
|----|-----------|------------|
| A-01 | A majority of customers need EDS to register or connect their domain for them. | Pilot observation. |
| A-02 | Customers will supply some of their own images and text. EDS provides generation help and structure. | Pilot observation. |
| A-03 | An average customer edits their site only occasionally. | Pilot analytics. |
| A-04 | Customers will accept EDS-reviewed publication with a short review window. | Customer interviews. |
| A-05 | Naira is the primary currency at launch. The schema supports other currencies. | Business confirmation. |
