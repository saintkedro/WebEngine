# 14. Domain and Hosting Management Proposal

**Status:** Proposal. **[Confirmed]** requirements: one year of eligible domain and hosting in the flagship package; configurable domain options and prices (extensions are not priced equally); customers retain ownership or documented beneficial control; EDS must not hold domains hostage; no invented registrar API capabilities; shared scalable hosting, not a project or database per customer unless justified. **[Confirmed, decision of 20 Dec 2026]** custom domains first, platform subdomains for preview and staging. **[Confirmed, [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md), 21 Dec 2026]** every publication also produces a downloadable static bundle (website export, section 2.8); export is never entitlement-gated and stays available for at least 90 days after a lapse; live serving is unchanged.

## 1. Domain management

### 1.1 What is known and not known

| Topic | Status |
|-------|--------|
| Vercel supports adding many custom domains to one project through an API (`addProjectDomain`, `verifyProjectDomain`, `getProjectDomain(s)`, `removeProjectDomain`), returns verification challenges when a domain is not yet verified, and documents unlimited domains on Pro with a soft limit of 100,000 | **Verified** in [Vercel multi-tenant reference](https://vercel.com/docs/platforms/multi-tenant-platforms/reference), page updated 14 Dec 2026 |
| Which DNS records Vercel requires for apex and `www` hosts, and wildcard handling for preview subdomains | Returned by the API at runtime and in Vercel docs. **Never hardcode record values** in EDS code or copy; always display what the API returns |
| Which registrars EDS will use, their APIs, per-extension wholesale costs, `.ng` eligibility rules and registration requirements | **Unknown. Must be researched with named providers** before any registration automation is promised. Not assumed in this document |
| Whether `.ng` registration needs local presence documents or other customer data | **Unknown**, to be verified with the registry or accredited registrars |
| Whether a registrar offers a reseller API with transfer-out and auth-code retrieval | **Unknown** per candidate registrar |

### 1.2 Domain model and states

```mermaid
stateDiagram-v2
  [*] --> requested
  requested --> registration_pending: EDS registers for customer
  requested --> dns_pending: customer supplied existing domain
  registration_pending --> registered: registrar confirms
  registration_pending --> error: registration failed
  registered --> dns_pending
  dns_pending --> verifying: records detected
  verifying --> active: verified and SSL issued
  verifying --> error: mismatch or timeout
  error --> dns_pending: customer or operator fixes
  active --> expiring: within reminder window
  expiring --> active: renewed
  expiring --> expired: lapse
  expired --> active: renewed within recovery window
  active --> transferred_out: customer moves domain
```

### 1.3 Three supported paths

| Path | Description | Included in flagship? | Effort |
|------|-------------|-----------------------|--------|
| A. EDS registers a new domain for the customer | EDS registers through a registrar account in a model that gives the customer ownership (see 1.5). Cost from the pricing engine, first year included for eligible extensions. | Yes (eligible extensions) | Operator workflow now, API automation later |
| B. Customer brings an existing domain | Customer keeps their registrar, adds the DNS records EDS provides. EDS charges no registration. | Allowed, but the included domain value is not refunded (policy decision) | Customer or operator DNS work |
| C. Preview only | Site served on a platform preview address until A or B completes. Not counted as published. | n/a | Automatic |

Platform subdomains such as `{slug}.preview...` serve preview and staging only (decision recorded). A customer subdomain on an EDS domain as a **permanent** address is **not** offered in the baseline plan. This could be revisited if customer research shows many customers cannot manage a custom domain (open decision).

### 1.4 Availability checking and registration

| Capability | MVP (pilot) | Later |
|------------|-------------|-------|
| Availability check | Operator checks manually at the registrar, or a **WHOIS or RDAP lookup** for informational purposes only, clearly labelled "indicative, not a reservation". An adapter hook `checkAvailability` is present but returns "not supported" unless a registrar integration is configured | Registrar API, once verified |
| Registration | **Manual workflow:** operator registers with the chosen registrar, records registrar, reference, dates and cost in `domains` | Registrar API adapter with idempotent calls |
| Renewal | Reminder emails, renewal quote, payment, operator renews, records new expiry | Automated renewal with registrar API |
| Transfer out | Documented process, operator assists with authorisation code | Self-service where the registrar permits |

The adapter interface treats every capability as **optional** (`RegistrarAdapter` with feature flags). The UI shows only what the configured adapter supports. This honours "do not invent domain API capabilities" and "do not fake domain registration": a manual workflow is shown as manual, with a "Prototype/manual" label for staff.

### 1.5 Customer ownership and "no hostage" policy

**[Proposal for policy, requires legal review]**

1. The customer is recorded as **registrant** wherever the registry and registrar allow it. Where EDS must register on a customer's behalf as a proxy, EDS signs a documented **beneficial control statement**: the domain belongs to the customer, EDS acts as agent, and EDS will transfer the domain on request.
2. The Website Manager shows the registrant, registrar and expiry, and a "How to move my domain" guide.
3. **Release commitment:** on request, EDS provides the transfer authorisation code and unlock within a stated number of days (period to be set in the terms), whether or not hosting is active, subject to registrar and registry rules (for example transfer lock periods).
4. Unpaid hosting does not prevent domain release. Hosting suspension and domain ownership are independent.
5. Domain renewal reminders are sent to the customer directly (not only to EDS), at multiple intervals.
6. Records of registration and any transfers are retained for dispute resolution.
7. **[Confirmed, ADR-0009]** The "no hostage" principle extends to the website itself: the owner can download the published site (section 2.8) and use it with the domain elsewhere.

### 1.6 DNS connection workflow (custom domain)

1. EDS adds the hostname to the hosting project through the API. Response includes verification instructions if the domain is not yet verified.
2. The Website Manager (or operator) shows a **DNS wizard** with the exact records returned, copy buttons, and a plain-language explanation. Wizard supports "I use my registrar's panel" and "Ask EDS to do it for me" (operator-assisted, needs the customer's explicit authorisation if EDS uses their registrar login; sharing passwords is discouraged, delegated access preferred).
3. A job polls DNS and the hosting API with exponential backoff (for example every minute at first, then every few hours, up to several days), storing `dns_checks`.
4. On success: SSL certificate issued by the platform (status read via API), domain moves to `active`, the project continues to publication (ADR-0009; previously "production job").
5. On failure: specific reason (record missing, wrong value, conflicting existing record, propagation pending) and a suggested fix, plus escalation to operator after a threshold.
6. Apex versus `www`: both are added, with a canonical redirect (primary host configurable, default to the one the customer uses).
7. Removal: when a business leaves or a domain is transferred, the hostname is removed from the hosting project and the table row marked, so a domain never serves another tenant's site (see tenant isolation).

### 1.7 SSL

Certificates are issued automatically by the hosting platform for verified domains. EDS stores and displays status (`ssl_status`) from the API and alerts on failures. SSL for a customer domain depends on correct DNS. The flagship feature "SSL security" is delivered through this mechanism, not through EDS-managed certificates.

### 1.8 Expiry tracking and reminders

| Reminder | Timing (configurable, proposal) | Channel |
|----------|--------------------------------|---------|
| First notice | 90 days before expiry | Email and in-app |
| Second | 60 days | Email and in-app |
| Third | 30 days | Email, in-app, WhatsApp-friendly message copy for operators to send |
| Fourth | 14 days | Email, in-app |
| Final | 3 days and on expiry | Email, in-app, operator call list |
| Post-expiry | Recovery window reminders (registry rules vary) | Email |

Admin dashboards show an expiry calendar and counts by month. Renewals are quoted through the pricing engine using the **renewal price for that extension** (domain renewal category), never assumed equal to registration.

## 2. Hosting management

### 2.1 Recommendation

**One shared multi-tenant deployment** (single Vercel project, single Supabase project) serves all customer websites. Customer sites are data plus a pinned theme version, rendered on demand and cached at the CDN.

| Question | Answer |
|----------|--------|
| Why | Cost, operations and deployment speed. A theme or security fix ships once. See doc 17 for modelled costs. |
| Alternatives | Per-customer Vercel projects or servers (rejected, cost and fan-out). Static export per customer to object storage plus CDN (viable cost-effective alternative, but loses dynamic features such as booking and ordering and adds a build pipeline per tenant; kept as a possible optimisation for fully static tiers). *ADR-0009 now requires a static bundle per publication for export (section 2.8), which removes the "build pipeline" cost from this option; whether live traffic is served from bundles remains open (D-52).* Multi-region or multi-cell architecture (premature, but the schema keeps the tenant key and a `cell_id` could be introduced later, see 2.5). |
| Cost | See doc 17. |
| Risks | Shared fate: one platform incident affects all sites. Noisy neighbour effects. Mitigation: caching, rate limits per tenant, staged rollouts, status page, clear communication. |

### 2.2 What "hosting" means to a customer

The flagship includes "one year of website hosting". In the platform this is the `hosting_active` entitlement (valid for one year, renewable). It covers: serving the published site on its domain, SSL, storage within fair-use limits, platform security updates, and basic backups of the customer's content. Fair-use limits (bandwidth, storage, number of images) are **business decisions** needed to protect cost (see doc 20). They should be stated in the terms and shown in the manager.

### 2.3 Deployment and publication

- Platform deployments are CI-driven and affect all tenants. Rollouts use preview deployments, automated tests and instant rollback.
- **Customer publication** is not a code deployment: it creates a snapshot record and invalidates cache tags for one site. This makes publication fast and cheap.
- Theme version rollouts happen through republication jobs in batches, monitored, with automatic halt on error rate increase.
- **Deployment recovery:** keep the previous production deployment available for instant rollback. Failed publication leaves the previous snapshot live. Failed jobs are retried and surfaced in admin (doc 12, 2.1 dead-letter).

### 2.4 Monitoring and usage

| Metric | Source | Use |
|--------|--------|-----|
| Site availability | Synthetic checks against a sample of tenant sites and the platform | Alerting |
| Error rates and latency | Platform logs and error tracking | Alerting |
| Per-tenant requests and transfer | Platform analytics or log drains (availability and cost to be verified) | Fair-use detection, cost allocation |
| Storage per tenant | `media_assets.byte_size` sums | Entitlement enforcement, cost model |
| Database size and growth by table | Database metrics | Scaling triggers |
| Job queue depth and failures | Job runner | Operations |
| Email volume and bounces | Email provider | Deliverability |

A per-tenant usage rollup table (`tenant_usage_daily`) is proposed to support fair-use enforcement and cost reporting without scanning raw logs.

### 2.5 Backups and recovery

| Layer | Approach |
|-------|----------|
| Database | Platform daily backups (7 days retained on Pro per published plan details, 14 on Team). Point-in-time recovery needs a paid add-on whose price must be verified. Plus a scheduled **logical export** (compressed, encrypted) to a separate storage provider with retention, and a **quarterly restore test** |
| Media | Object storage durability from the provider plus a periodic inventory and replication of originals to a second location (decision pending on cost and provider) |
| Configuration | Infrastructure and environment configuration documented and reproducible, secrets kept in the platform secret store with a break-glass procedure |
| Customer-level restore | Because content is versioned (publications), restoring a customer to an earlier publication is a normal operation. Restoring deleted items relies on soft deletes within a retention window |
| Disaster recovery | RPO and RTO targets to be agreed (open decision). Document runbooks for database restore, platform redeploy, and DNS or domain provider issues |

### 2.6 Scaling triggers and future cells

If a single database or project becomes limiting, the schema's tenant key makes it possible to split tenants across **cells** (several Supabase projects, each hosting a range of tenants) with a small routing table. This is **not** built now. The triggers that justify it are in doc 17.

### 2.7 Hosting renewal and suspension

Hosting renews annually through the pricing engine (hosting category). Policy to be decided: reminder schedule, grace period after expiry (site stays online), suspension behaviour (public holding page vs. offline), data retention period after suspension and the process before deletion. **No deletion occurs without notice**, and customers can always export their data and obtain their domain.

**[Confirmed, ADR-0009]** Partly resolves D-17: website export stays available for at least 90 days after a subscription lapses, and on request after that. The rest of the renewal and suspension policy above remains open.

### 2.8 Website export (static bundle)

**[Confirmed, ADR-0009]**

1. Each publication produces an immutable static bundle: HTML pages, theme CSS, approved published media, sitemap, robots file and a manifest with a checksum. No repository is created per client.
2. The bundle runs without EDS: no scripts, no EDS-hosted assets, system fonts. Forms default to mailto and WhatsApp buttons with a documented, replaceable form `action`.
3. Only the owner can download it, from the Website Manager or through an expiring staff link at handover. Links are signed and expire; downloads are audited.
4. Export is never gated by an entitlement: available while active, for at least 90 days after a lapse, and on request after that.
5. Tests scan every bundle for internal identifiers, tokens and unpublished content.
6. The theme's CSS and markup in the bundle may be used for that business's own website indefinitely; the licence is not transferable and not resellable (ADR-0009, supersedes the D-16 recommendation on this point).
7. **[Proposal]** Bundles add storage per publication; retention of older bundles (for example keep the latest and regenerate older ones on demand) is decided with D-52 and modelled in doc 17.
