# 16. Security and Privacy Plan

**Status:** Proposal. **[Confirmed]** Security is a foundational requirement. The list of controls in the brief (authentication, RBAC, tenant isolation, server-side authorisation, validation, upload validation, secure image handling, rate limiting, web attack protection, audit logs, webhook verification, backup and recovery, privacy-conscious analytics, retention controls, data export, deletion workflows, privacy notices and consent) is addressed below.

**Legal note.** This document is an engineering plan, not legal advice. Nigerian data protection obligations (the Nigeria Data Protection Act and regulator guidance), tax and consumer protection rules, and domain registry rules must be reviewed by qualified Nigerian counsel before launch. Specific legal requirements are not asserted here beyond what is listed as an open item in [20-open-decisions.md](20-open-decisions.md).

## 1. Security objectives

1. A business can only ever see and change its own data.
2. Money and entitlements are only changed by verified, audited server logic.
3. A compromised customer account cannot affect other customers or platform configuration.
4. Staff access is least-privilege, logged and reviewable.
5. Public websites cannot be used to attack visitors (XSS, malicious uploads, scripts) or to scrape private data.
6. The platform can recover from data loss and from incidents with known procedures.

## 2. Threat model (summary)

| Asset | Threat | Primary controls |
|-------|--------|------------------|
| Customer business data | Cross-tenant access, SQL injection, IDOR | RLS, server-side authorisation, parameterised queries, isolation tests (doc 06) |
| Enquiries (visitor personal data) | Leakage, scraping, spam flooding | RLS, no public read paths, rate limits, anti-spam, retention |
| Payments and entitlements | Amount tampering, forged webhooks, replay, privilege escalation | Server-calculated amounts, signed and verified webhooks, idempotency, audit (doc 15) |
| Pricing configuration | Unauthorised or mistaken price changes | Role separation, approvals, audit, preview, validation |
| Staff tools | Account takeover, insider misuse | MFA, session policy, least privilege, impersonation logging, separate hostname |
| Tenant websites | XSS via rich text, malicious uploads, domain takeover, defacement | Content sanitisation, strict CSP, file validation, domain lifecycle control, immutable publications |
| Domains | Dangling DNS, takeover of removed domains, expiry loss | Remove hostnames from hosting on release, ownership records, expiry reminders |
| Secrets | Leak via repository or logs | Environment variables, secret scanning, rotation |
| Availability | DDoS, abuse, runaway cost | CDN, rate limits, per-tenant quotas, spend alerts |

## 3. Authentication and session management

| Topic | Control |
|-------|---------|
| Provider | Supabase Auth (email and password, magic link, optional phone OTP). Whether SMS OTP is used depends on delivery reliability and cost in Nigeria (open decision; do not assume) |
| Passwords | Minimum length and breached-password check where supported, no composition-rule theatre. Hashing handled by the provider |
| Email verification | Required before purchase confirmation emails and before publishing |
| MFA | **Mandatory for all EDS staff.** Optional (encouraged) for business owners. Required for sensitive actions such as changing the owner email or requesting data deletion (step-up re-authentication) |
| Sessions | HTTP-only, secure, same-site cookies. Short access tokens with refresh. Absolute and idle timeouts, shorter for admin. Session revocation on password change and on staff deactivation |
| Account recovery | Rate-limited, notifies the account email, does not reveal whether an account exists |
| Invitations | Single-use, expiring tokens bound to the invited email |
| Brute force | Rate limiting and temporary lockouts per account and per IP, CAPTCHA fallback if abuse is detected |
| Hostname separation | Admin on a separate hostname with separate cookie scope so a customer-side XSS cannot read admin cookies |

## 4. Authorisation

- **Roles:** customer `owner`, `editor`, `viewer`. Staff `support`, `operator`, `admin`, `super_admin` (matrix in doc 12).
- Authorisation is checked **on the server** at the action level and in the database through RLS (doc 04 and 06). Frontend role checks only change what is shown.
- Permissions are defined as capability checks (for example `pricing.publish`, `refund.approve`) mapped from roles in one module, to avoid scattered role string comparisons.
- Sensitive operations (price publication, refund approval, role changes, suspension, data deletion) are **step-up** protected: recent re-authentication and, where configured, second approver.
- The service role key never reaches client code, and server-only modules enforce it.

## 5. Input validation and common web attacks

| Attack | Mitigation |
|--------|-----------|
| Injection (SQL, command) | Parameterised queries and typed query builders only. No dynamic SQL from user input. Database functions with pinned `search_path` |
| XSS | React escaping by default. Rich text stored as a restricted structured format (for example a small block and mark schema), rendered through a safe serializer, not raw HTML. If HTML is ever stored, sanitise with an allow-list sanitiser on write and render. Strict **Content Security Policy** on all surfaces, with nonces, no inline scripts on tenant sites, no third-party scripts |
| CSRF | Server Actions and same-site cookies, origin checks, anti-CSRF tokens for custom endpoints |
| SSRF | Any server-side fetch of user-supplied URLs (for example link checks) goes through a restricted fetcher: block private ranges, limit redirects, timeouts, size caps |
| Clickjacking | `frame-ancestors` CSP and X-Frame-Options. Preview iframes use a controlled origin |
| Open redirects | Redirect targets validated against allow-lists |
| Mass assignment | Zod schemas with explicit allowed fields. Tenant, status and money fields never accepted from customers |
| IDOR | Every resource lookup includes the tenant condition and RLS. Tests in doc 06 |
| Path traversal and file abuse | Storage paths generated by the server, never from filenames |
| Dependency vulnerabilities | Lockfiles, automated dependency alerts, CI audit, patch policy with timelines, minimal dependency principle |
| Security headers | HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP, cache-control rules for authenticated pages |
| Rate limiting | At the edge and in the application: login, signup, password reset, quote creation, enquiry submissions (per IP, per site, per email), uploads, API routes. Shared store for counters (decision pending between a managed Redis-compatible service and database-backed limits) |
| Bots and spam | Honeypot field, timing checks, per-IP and per-site rate limits, optional managed challenge when thresholds are breached, spam score stored, spam folder with restore |

## 6. File upload and image handling

**[Confirmed]** File upload validation and secure image handling.

1. **Allow-list:** images only in the base package (JPEG, PNG, WebP, optionally AVIF). Documents (for example PDF brochure) only if a feature requires it, with separate rules. SVG uploads are **not accepted** from customers in v1 because of script risk (or are sanitised with a vetted pipeline, a decision to confirm).
2. **Validation order:** size limit before reading, detect type by **content sniffing** (magic bytes) not only extension or header, reject mismatches, enforce maximum dimensions and pixel count (decompression bomb protection), reject animated formats if not supported.
3. **Processing:** re-encode every image server-side (strips embedded scripts and metadata such as GPS EXIF), generate fixed responsive variants and modern formats, store content-hashed names.
4. **Storage paths:** server-generated, tenant-prefixed, no user-controlled path segments.
5. **Malware scanning:** scan uploads with a scanning service or engine before marking `clean` (tool choice open). Unscanned files are not served publicly.
6. **Serving:** from a separate cookieless domain or path with `Content-Type` set explicitly, `nosniff`, no directory listing.
7. **Quotas:** per-business storage and upload rate limits aligned with entitlements.
8. **Abuse content:** a reporting route and takedown procedure for illegal or abusive content on customer sites, with operators able to unpublish quickly (policy and acceptable-use terms required).

## 7. Tenant isolation

Defined in [06-tenant-isolation.md](06-tenant-isolation.md): RLS everywhere, server authorisation, storage policies, cache tags, hostname resolution, automated leakage tests, independent penetration test before the pilot.

## 8. Audit logging

| Event class | Examples |
|-------------|----------|
| Authentication | Sign in, failed attempts, MFA changes, password reset, session revocation |
| Commercial | Price create, submit, approve, publish, discount changes, refunds, manual payments, manual entitlement grants |
| Content and publication | Publish, unpublish, restore, theme switch, domain changes |
| Staff access | Impersonation start and end, data exports, role changes, suspension |
| Data rights | Export requests, deletion requests and executions |
| Security | Webhook signature failures, repeated authorisation failures, secret rotation |

Properties: append-only, includes actor, time, request id, IP (hashed or truncated per policy), before and after values for configuration changes, and no secrets or full payment data. Logs are retained long term, partitioned, protected from modification, and reviewed through dashboards and alerts for sensitive patterns.

## 9. Secrets and configuration

1. Secrets only in environment variables of the hosting platform and local untracked files. `.env*` files git-ignored.
2. **Never commit secrets.** Pre-commit and CI secret scanning (for example gitleaks).
3. Separate keys per environment. Least-privilege API tokens (for example Vercel token limited to domain management for the single project).
4. Rotation procedure documented, with ability to rotate Paystack keys, Supabase keys and email keys in under a defined time.
5. Staff access to production consoles through SSO or MFA-protected accounts, with periodic access reviews.

## 10. Privacy by design

### 10.1 Roles in data processing

**[Proposal, requires legal confirmation]**

| Data | Who decides purposes | EDS role (likely) |
|------|---------------------|-------------------|
| Customer (business owner) account, billing and contact data | EDS | Controller |
| Website content and business information | The customer | Customer controls, EDS processes on their behalf |
| Enquiries submitted by website visitors | The customer (the business receiving enquiries) | **Processor** for the business, though EDS controls some operational uses (spam prevention, security) |
| Platform analytics about EDS marketing site visitors | EDS | Controller |

The commitment in the brief is that **customers own their business information and enquiries**. That is reflected in terms, in export features, and in the restriction that EDS does not use enquiry contents for its own marketing.

### 10.2 Data minimisation and inventory

Maintain a data inventory table listing each personal data category, purpose, lawful basis (as advised by counsel), location, retention, and access roles. Examples: account email and phone, billing records, enquiry name, phone, email and message, IP hashes, uploaded images (may contain people), staff data.

- Enquiry forms request only the fields the business needs (name plus one contact method plus message by default).
- IP addresses are not stored raw for enquiries: store a salted hash with rotation for abuse detection, or short-lived raw logs in the edge layer only.
- Marketing and product analytics are **privacy-conscious**: prefer cookieless, aggregate analytics. No fingerprinting. No third-party ad pixels on customer sites by default (an add-on integration would require disclosure and consent mechanics).

### 10.3 Notices and consent

| Item | Detail |
|------|--------|
| EDS privacy notice | Plain-language, covers account, payment, marketing site data, retention, rights, contacts, international transfers (Supabase, Vercel, email provider regions) |
| Terms for customers | Ownership of content, domain commitments, acceptable use, support entitlements, refunds, suspension, data export and deletion |
| Data processing terms | Between EDS and each business for enquiry data |
| Visitor-facing notice on customer sites | Generated privacy notice template per site (business name, contact, what the form collects, how long it is kept), editable within limits, reviewed by counsel as a template |
| Consent capture | Enquiry forms show purpose text with a consent statement when required, store `consent_given_at` and `consent_text_version`. Marketing opt-ins are separate, unticked and optional |
| Cookies | Default sites use no non-essential cookies, so no banner is required. If analytics or integrations add cookies, a consent mechanism must be added **before** enabling them |
| Children | Education sites may involve minors' information (admissions). Enquiry forms for schools collect parent or guardian contact, not child data, by default |

### 10.4 Data subject and customer rights

- **Export:** owners can export their business data (profile, content, catalogue, media, enquiries, orders) as machine-readable files (JSON and CSV plus media archive) through a job, delivered by an expiring secure link.
- **Correction and deletion:** customers edit their own data. Deletion workflow described below. Visitors who submitted an enquiry contact the business (controller). The business can delete or anonymise an enquiry from the manager. EDS provides a visitor contact route for requests and forwards them to the business.
- **Access requests about EDS-controlled data** are handled by an EDS procedure and a named contact.

### 10.5 Retention (proposal, to be confirmed by counsel and business)

| Data | Default retention |
|------|-------------------|
| Active business content and enquiries | While the business is active |
| After closure or non-renewal | Retention window (for example 30 to 90 days) with notices, export available, then deletion or anonymisation |
| Orders, invoices, payment records | Required financial retention period (legal advice needed) |
| Audit logs | Long term, personal data minimised |
| Spam-flagged enquiries | Short (for example 30 days) |
| Notification delivery logs | 90 days |
| Support tickets | Period after resolution, then anonymised |
| Backups | Rolling retention. Deleted data persists in backups until they expire, stated in the privacy notice |

### 10.6 Deletion workflows

1. Owner requests deletion in the manager (step-up authentication) or staff process a verified request.
2. System shows consequences (site goes offline, domain handling, export option) and the grace period.
3. During the grace period the site may be suspended, and the request can be cancelled.
4. Domain handling: the domain is **released or transferred per the customer's instruction** before the site is removed, never silently lost.
5. After the grace period a deletion job removes content, media and personal data, anonymises records that must be retained (orders keep amounts and tax data but business identifiers are minimised where lawful), removes hostnames from hosting, and writes a completion audit event.
6. Backups expire according to schedule.

## 11. Third-party and sub-processor management

Maintain a register: Supabase, Vercel, Paystack, email provider, registrar(s), error tracking and monitoring, image or scanning services, AI provider if used. For each: data shared, region, security documentation, contract or DPA status, exit plan. **AI note:** do not send customer personal data or enquiry content to an AI provider unless the processing terms permit it and the customer is informed. Draft generation should use only business facts the customer supplied for website copy, and that use is disclosed in the privacy notice.

## 12. Security operations

| Practice | Plan |
|----------|------|
| Secure development | Threat modelling per phase, code review required, protected main branch, CI gates (doc 05 section 8) |
| Testing | Unit and integration tests for security properties, dependency scanning, static analysis, DAST on staging before pilot, independent penetration test before pilot and annually |
| Vulnerability disclosure | Security contact on the EDS site, triage process |
| Monitoring | Alerting on auth anomalies, webhook failures, unusual data volume per tenant, new staff role grants, high error rates |
| Incident response | Documented runbook: detect, contain, assess, notify (customers and regulator as the law requires, within the legally required timeframe, to be confirmed by counsel), recover, review. Contact tree, communication templates, evidence preservation |
| Backup and recovery | Doc 14 section 2.5, quarterly restore tests, RPO and RTO targets to be set |
| Access reviews | Quarterly review of staff roles, API keys and third-party access |
| Training | Security and privacy briefing for operators and support, including phishing and social engineering, safe handling of customer registrar credentials (avoid sharing passwords, use delegated access) |
| Business continuity | Key person risk documented, break-glass access to critical systems |

## 13. Compliance checklist for the pilot gate

1. Isolation test suite passing and independent pen test completed with high findings fixed.
2. MFA enforced for staff.
3. Webhook verification and reconciliation verified in staging.
4. CSP and headers verified on all surfaces.
5. Upload pipeline abuse tests passed.
6. Backups restored successfully in a drill.
7. Privacy notice, terms, data processing terms and consent text reviewed by counsel.
8. Export and deletion workflows tested end to end.
9. Secrets scan clean, key rotation procedure rehearsed.
10. Incident response runbook exercised in a tabletop session.
