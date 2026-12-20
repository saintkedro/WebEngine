# 17. Infrastructure Cost Model (100 to 20,000 businesses)

**Status:** Planning estimate. **Not a quotation.** All supplier prices are **list prices read from public supplier pages on 20 December 2026** and must be re-verified before any procurement decision. All traffic, storage and email volumes are **assumptions**, stated explicitly so they can be replaced with pilot measurements. Items whose prices could not be verified are listed as **unpriced**, not guessed.

All amounts are in **US dollars per month**, because the suppliers bill in dollars. Naira cost depends on the exchange rate at billing time and on card or foreign-currency payment arrangements, which are not assumed here. Multiply by the current rate when budgeting, and keep a currency risk allowance (see section 8).

## 1. Method

1. For each scenario, derive usage (page views, bytes delivered, requests, media storage, database size, emails) from stated per-tenant assumptions.
2. Apply verified unit prices.
3. Add unpriced items and operating costs as separate lines.
4. Show sensitivity (low and high traffic) for the 20,000 scenario because bandwidth dominates.

## 2. Verified supplier prices used

| Supplier and item | List price used | Source |
|-------------------|-----------------|--------|
| Supabase Pro plan | $25 per month, includes $10 compute credit (covers one Micro instance), 8 GB disk, 100 GB file storage, 250 GB egress, 250 GB cached egress, 100,000 monthly active users, 7-day daily backups | [Supabase pricing](https://supabase.com/pricing) |
| Supabase compute | Micro about $10, Small about $15, Medium about $60, Large about $110, XL about $210, 2XL about $410 per month | [Compute and Disk](https://supabase.com/docs/guides/platform/compute-and-disk) |
| Supabase disk overage (gp3) | $0.125 per GB beyond 8 GB | same |
| Supabase file storage overage | $0.0213 per GB beyond 100 GB | [Storage pricing](https://supabase.com/docs/guides/storage/pricing) |
| Supabase cached egress overage | $0.03 per GB beyond 250 GB | [Storage egress blog](https://supabase.com/blog/storage-500gb-uploads-cheaper-egress-pricing) |
| Supabase uncached egress overage | $0.09 per GB beyond 250 GB | pricing page |
| Supabase image transformations | 100 included on Pro, then $5 per 1,000 | [billing docs](https://supabase.com/docs/guides/platform/billing-on-supabase) |
| Vercel Pro | $20 per paid seat per month, includes $20 monthly usage credit | [Vercel pricing](https://vercel.com/docs/pricing), [blog](https://vercel.com/blog/new-pro-pricing-plan) |
| Vercel Fast Data Transfer (on demand) | $0.15 per GB | same |
| Vercel CDN requests (on demand) | $2.00 per million | same |
| Vercel Fast Origin Transfer | $0.06 per GB | same |
| Vercel Flat Rate CDN | New Pro teams default to it, with 1 million requests and 1 TB transfer included; **tier prices not retrieved** | [Vercel blog update](https://vercel.com/blog/new-pro-pricing-plan) |
| Resend (transactional email) | Free 3,000 per month (100 per day); Pro $20 for 50,000, $35 for 100,000; Scale $90 for 100,000, $160 for 200,000, $350 for 500,000, $650 for 1,000,000, $825 for 1,500,000, $1,150 for 2,500,000; overage $0.46 to $0.90 per 1,000 | [Resend pricing](https://resend.com/pricing) |
| Paystack local transaction fee | 1.5% + ₦100 (₦100 waived under ₦2,500), capped at ₦2,000 | [Paystack pricing](https://paystack.com/pricing) |

## 3. Scenario assumptions

| Parameter | 100 | 1,000 | 5,000 | 10,000 | 20,000 | Note |
|-----------|-----|-------|-------|--------|--------|------|
| Active published tenants | 100 | 1,000 | 5,000 | 10,000 | 20,000 | Target ramp |
| Page views per site per month (base) | 500 | 1,000 | 2,000 | 3,000 | 5,000 | **Assumption.** Small business sites with little paid promotion. Rises with maturity and campaigns. Replace with pilot data |
| Data delivered per page view (base) | 0.6 MB | 0.6 MB | 0.6 MB | 0.6 MB | 0.6 MB | **Assumption.** HTML plus optimised images and fonts, with browser caching ignored (conservative) |
| CDN requests per page view | 10 | 10 | 10 | 10 | 10 | **Assumption** |
| Media stored per tenant | 200 MB | 300 MB | 400 MB | 500 MB | 500 MB | **Assumption.** After processing into variants |
| Database size per tenant (including indexes and history) | 10 MB | 10 MB | 10 MB | 10 MB | 10 MB | **Assumption** |
| Share of delivered bytes fetched from origin storage | 5% | 5% | 5% | 5% | 5% | **Assumption.** Cache hit ratio about 95% |
| Enquiries per 1,000 page views | 3 | 3 | 3 | 3 | 3 | **Assumption** (0.3% conversion), one notification email each |
| System emails per tenant per month (receipts, reminders, notices) | 3 | 3 | 3 | 3 | 3 | **Assumption** |
| Supabase compute tier | Micro | Small | Medium | Large | XL | Chosen so recommended maximum database size is not exceeded. Must be load tested |
| Vercel paid seats | 2 | 2 | 2 | 2 | 2 | **Assumption** |

## 4. Base case results

| Line | 100 | 1,000 | 5,000 | 10,000 | 20,000 |
|------|-----|-------|-------|--------|--------|
| Page views per month | 50 thousand | 1 million | 10 million | 30 million | 100 million |
| Data delivered (GB) | 30 | 600 | 6,000 | 18,000 | 60,000 |
| CDN requests per month | 0.5 million | 10 million | 100 million | 300 million | 1 billion |
| Media storage (GB) | 20 | 300 | 2,000 | 5,000 | 10,000 |
| Database size (GB) | 1 | 10 | 50 | 100 | 200 |
| Emails per month | about 450 | about 6,000 | about 45,000 | about 120,000 | about 360,000 |
| **Vercel** seats | $40 | $40 | $40 | $40 | $40 |
| Vercel data transfer at $0.15 per GB | $5 | $90 | $900 | $2,700 | $9,000 |
| Vercel CDN requests at $2 per million | $1 | $20 | $200 | $600 | $2,000 |
| Vercel usage after $20 credit | $0 | $90 | $1,080 | $3,280 | $10,980 |
| **Vercel subtotal (on-demand list)** | **$40** | **$130** | **$1,120** | **$3,320** | **$11,020** |
| **Supabase** Pro base | $25 | $25 | $25 | $25 | $25 |
| Compute above the $10 credit | $0 | $5 | $50 | $100 | $200 |
| Disk overage | $0 | $0.25 | $5 | $12 | $24 |
| Storage overage | $0 | $4 | $41 | $104 | $211 |
| Origin cached egress overage | $0 | $0 | $2 | $20 | $83 |
| **Supabase subtotal** | **$25** | **$35** | **$122** | **$260** | **$542** |
| **Email** (smallest listed plan covering volume) | $20 (Pro) | $20 (Pro) | $20 (Pro) | $160 (Scale 200k) | $350 (Scale 500k) |
| **Priced subtotal** | **$85** | **$185** | **$1,262** | **$3,740** | **$11,912** |
| Priced subtotal per tenant per month | $0.85 | $0.19 | $0.25 | $0.37 | $0.60 |

Rounded totals: about $85, $185, $1,260, $3,740, $11,900 per month. The totals are for **priced** items only. See section 6 for unpriced items.

Reading the table: for the first few thousand tenants the platform is cheap per tenant. Beyond that, **delivery bandwidth is about 92 percent of the priced total at 20,000 tenants** ($11,000 of $11,912). Everything else combined is under $1,000 per month at that scale.

## 5. Sensitivity at 20,000 tenants

| Case | Page views per site | MB per view | Vercel on-demand | Supabase | Email | Priced total |
|------|--------------------|-------------|------------------|----------|-------|--------------|
| Low | 2,500 | 0.4 | about $4,020 | about $482 | $350 | about $4,850 |
| Base | 5,000 | 0.6 | about $11,020 | about $542 | $350 | about $11,910 |
| High | 10,000 | 1.0 | about $34,020 | about $752 | $650 | about $35,420 |

Conclusion: delivery cost varies about sevenfold across plausible assumptions. **Measuring real traffic in the pilot is the single most valuable step for cost accuracy.**

### Cost levers

| Lever | Effect | Notes |
|-------|--------|-------|
| Leaner pages (fewer, smaller images, no heavy scripts) | Directly reduces bytes per view | Theme performance budgets (doc 07) |
| Longer cache lifetimes and static generation | Reduces origin hits and function compute | Cache tags per tenant |
| Image optimisation to modern formats with fixed sizes | Reduces bytes and transformation charges | Pre-generate at upload |
| Vercel Flat Rate CDN or Enterprise agreement | May change unit cost materially | **Tier prices must be requested from Vercel** |
| Moving delivery to a lower-egress-cost CDN (for example Cloudflare in front of or instead of the platform CDN) | Large reduction at high volume | Must verify plan terms and pricing for custom hostnames (SaaS) and image delivery. Keep as the main migration option |
| Fair-use limits in hosting terms | Caps outliers | Business decision (doc 20) |
| Bot filtering | Removes non-human traffic | Rate limiting and CDN firewall rules |

## 6. Unpriced and variable items

These are real costs that were **not** priced because verified prices were not obtained or depend on EDS decisions.

| Item | Why unpriced | What to do |
|------|--------------|-----------|
| Vercel function compute and ISR (Active CPU, invocations, memory, ISR reads and writes) | Rates not retrieved | Obtain from Vercel pricing docs, then estimate using pilot telemetry |
| Vercel Flat Rate CDN tiers | Not retrieved | Request from Vercel |
| Supabase point-in-time recovery and larger backup retention | Add-on price not retrieved | Check pricing page |
| Supabase read replicas, Supavisor or connection add-ons, custom domains for Supabase | Depends on load test | Include after load testing |
| Supabase Team plan ($599 per month list) | Only needed if SOC 2 reporting, longer backups or SLAs are required by customers or investors | Decide based on requirements. Add $599 to every scenario if required |
| Background job runner (Inngest, Trigger.dev, or database queue) | Candidate not selected | Select, then price. Postgres-backed queue uses database capacity only |
| Error tracking, logging, uptime monitoring | Tool not selected | Select and price (budget a line for it) |
| Malware or content scanning for uploads | Tool not selected | Select and price |
| AI drafting provider | Optional, provider not selected | Per-site token cost times volume, once the use is decided |
| Domain registration cost of goods (per extension, wholesale) | **Unknown, depends on registrar and extension.** Likely the largest per-customer cash cost in year one because the flagship includes a domain | **Obtain wholesale prices for each extension offered** and add as cost of goods in the commercial model |
| Registrar API or reseller programme fees | Unknown | Research |
| Business email (mailboxes add-on) provider costs | Provider not selected | Price per mailbox from the chosen provider, set the add-on price above cost |
| Paystack fees | Revenue-side, paid per transaction | See section 7 |
| SMS or WhatsApp notifications | Not planned in the base scope | Price only if introduced |
| Staging and development environments | Smaller instances | Budget about the cost of one extra Pro project plus small compute (to be priced) |
| Developer tooling subscriptions, design tools, testing services, penetration test | EDS-specific | Quote from vendors |
| Support and operations staffing | EDS-specific | Section 7 |

**Contingency recommendation:** add a planning contingency (for example 20 to 30 percent) to the priced subtotal for unpriced infrastructure until items above are priced. This percentage is an **EDS planning assumption**, not a supplier price.

## 7. Operating cost drivers outside cloud invoices

### 7.1 Payment fees

At the initial baseline of ₦47,500 and the published local fee, the gateway fee is ₦812.50 per package (1.5% = ₦712.50 plus ₦100), assuming a local card payment and no fee pass-through. For 20,000 packages sold at the baseline price, gateway fees would total ₦16.25 million. These numbers are **illustrative arithmetic**, not a forecast: actual mix of channels, prices, discounts and renewals will differ, and VAT treatment of fees should be confirmed.

### 7.2 Human operations (illustrative model, parameters to be replaced by pilot data)

| Activity | Volume assumption | Minutes each | Hours per year at 20,000 sites |
|----------|-------------------|--------------|-------------------------------|
| Human review of sites | 25% of sites | 15 | 1,250 |
| Domain and DNS assistance | 30% of sites | 20 | 2,000 |
| Support tickets | 0.5 per site per year | 10 | 1,667 |
| Payment exceptions and reconciliation | 3% of orders | 15 | 150 |
| **Total** | | | **about 5,070 hours** |

At about 1,800 productive hours per person per year that is roughly **2.8 full-time-equivalent staff** at the 20,000-site level over a year, which is small compared with 20,000 manually built sites, **if** the assumptions hold. The sensitive parameters are the human review rate and domain assistance rate. Each ten-point change in the review rate changes hours by about 500. EDS payroll cost per person is not assumed. Campaign surges concentrate the load, so peak staffing is higher than the annual average.

### 7.3 Per-customer economics (framework only)

Per customer, year one: revenue (price record at the time, after discounts and tax treatment) minus gateway fee, domain cost of goods, share of infrastructure (about $0.60 per tenant per month in the 20,000 base case, to be converted to naira), operator and support time, and acquisition cost. Renewals have no domain registration or onboarding cost but carry renewal-price domain costs. Build this as a spreadsheet owned by EDS finance once domain costs and the exchange rate policy are known. **The platform data model (order snapshots, domain cost fields, usage rollups) is designed to feed this report.**

## 8. Scaling triggers

| Trigger (measured) | Response |
|--------------------|----------|
| Database CPU sustained above about 60 percent or connection saturation | Raise compute tier, tune queries, add pooling, then consider read replica |
| Database size approaching the recommended maximum for the compute tier (Micro 10 GB, Small 50 GB, Medium 100 GB, Large 200 GB, XL 500 GB per the compute documentation) | Move up a tier, archive old enquiries, audit and payment event partitions |
| Disk IO budget exhaustion on shared-CPU tiers | Move to a dedicated-CPU tier (Large or above) |
| Delivery spend exceeds a threshold (for example a percentage of hosting revenue) | Review caching and image weights, negotiate Flat Rate or Enterprise terms, evaluate the CDN migration |
| Storage above a few terabytes | Consider lifecycle rules, deduplication, cold storage for originals, external object storage with cheaper egress |
| Email volume above a plan tier | Move tier, move to a lower-cost provider (for example a cloud email service), batch notifications into digests |
| Job queue lag or operator backlog | Increase concurrency, add automation to checks, or add operator capacity |
| 20,000-tenant planning in one database becoming a risk | Plan cell-based partitioning (several database projects behind a routing table), not required before the pilot |
| Customer or investor demand for compliance attestations | Move to Supabase Team or Enterprise (and equivalent for hosting) |
| Currency movement | Review pricing records (they are data, so can be changed with notice) and the cost of foreign-currency billing |

## 9. Cost control mechanisms in the product

1. Per-tenant usage rollups (requests, bytes, storage) feed fair-use alerts and a cost-per-tenant admin report.
2. Spend alerts and caps on hosting accounts, with alert thresholds before plan limits.
3. Upload size and image count limits tied to entitlements.
4. Bot and abuse rate limiting to avoid paying for malicious traffic.
5. Monthly cost review comparing actual invoices with this model, updating assumptions each month during the pilot and the first six months of launch.

## 10. Procurement verification checklist

Before committing to any plan:

1. Re-read each supplier page and record the date and exact tier.
2. Request written quotes for Vercel (Flat Rate CDN or Enterprise) and ask about regional performance for Nigerian users.
3. Confirm Supabase regions and measure latency to Nigeria from candidate regions. Confirm backup and point-in-time recovery pricing.
4. Obtain registrar wholesale prices and API terms for each domain extension EDS will include.
5. Confirm payment settlement terms, KYC requirements and fee treatment with Paystack.
6. Confirm tax treatment of foreign-currency supplier invoices with EDS accountants.
