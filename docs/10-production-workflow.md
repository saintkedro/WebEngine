# 10. Website Production Workflow

**Status:** Approved planning baseline, amended by [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md) (21 December 2026). The 15-step workflow is **[Confirmed]** from the master instruction. **[Confirmed, ADR-0009]** Production is organised as **projects running versioned workflow templates**; the 15 steps are the launch package template. State keys, quality checks and throughput design remain proposals; template keys are now fixed in `packages/domain-workflow/src/templates.ts` (Phase 3 step 2), which is the source of truth for stages, transitions, tasks and client labels.

## 1. Principles

1. EDS does not hand-build thousands of unrelated sites. A website is produced by **configuring** a theme, an industry blueprint and the customer's content.
2. Automation does the repeatable work. Humans handle exceptions, risk and domain assistance.
3. Nothing is invented. Generated copy uses only facts the customer supplied, and customers approve important generated content before publication.
4. Every transition is explicit, logged and reversible where possible.
5. **One workflow model for all EDS work (ADR-0009).** The launch package, custom websites and later apps run through the same engine, so the workflow outlives any single offer.

## 1a. Workflow model (ADR-0009)

| Concept | Meaning |
|---------|---------|
| Offer | What is sold and its price rules, in the pricing engine (doc 08) |
| Workflow template | Versioned data: stages, allowed transitions, guards (for example "payment verified"), human or automated step, required staff capability, client-visible label, optional SLA |
| Project | One engagement for one business running one pinned template version, with an accountable staff owner, tasks, milestones, approvals, change requests, deliverables and a timeline |

Every template refines one shared lifecycle spine:

```mermaid
flowchart LR
  Lead --> Qualified --> Quoted --> Accepted --> Funded --> Discovery[Discovery or onboarding]
  Discovery --> InProduction[In production] --> InternalReview[Internal review] --> ClientApproval[Client approval]
  ClientApproval -- changes requested --> InProduction
  ClientApproval --> Handover --> Delivered --> Care --> Closed
```

Rules:

1. Legal transitions are enforced **in the database** for the project's template version; every transition is audited with actor, reason and time. Replaces "enforced in one function" for production jobs.
2. **Funded gate:** no production stage starts before a verified payment or deposit (server-side verification, doc 15). Before Phase 6 a staff member may mark an order paid only in labelled prototype mode, audited.
3. **Approvals** record who, when and exactly which version (preview checksum or design link). "Request changes" needs a comment. Staff may record an offline approval only with a reason and evidence; it is marked "recorded by staff".
4. **Change requests** for out-of-scope work are priced and approved by the client before work starts.
5. **Handover** is a checklist: deliverables, export available, domain status, client sign-off.
6. Every project has **one accountable staff owner**; tasks are assignable; no person is hardcoded into a template. Steps declare a required capability, not a named person.
7. Internal stages map to **client-visible labels** defined in the template.
8. The kernel does not grow into a project management, CRM or accounting suite.

Templates at Phase 3:

| Template | Use | Notes |
|----------|-----|-------|
| `launch_package` | Business Launch Package | Section 2. Mostly automated; staff handle exceptions |
| `custom_website` | Custom websites, on the engine by default with a bespoke Exclusive theme | Section 2a |
| Later: `web_app`, `care_plan` | Bespoke code and ongoing care | Added as data when needed |

## 2. Launch package template

*Amended by ADR-0009:* the template starts from a lead and an EDS-issued quote instead of customer registration and self-selected package, and provisioning (business, starter website, owner invitation) follows verified payment. The keys below are implemented as written, plus two terminal stages, `closed` (from `care`) and `cancelled` (from `lead`, `quoted` or `payment_pending`, with a reason), and a `changes_requested` route back from approval. The definition lives in `packages/domain-workflow/src/templates.ts` and is synced to the database as a versioned template.

```mermaid
stateDiagram-v2
  [*] --> lead
  lead --> quoted: EDS issues quote
  quoted --> payment_pending: quote accepted, order created
  payment_pending --> payment_verified: verified by backend only
  payment_pending --> cancelled: expired or abandoned
  payment_verified --> provisioned: business, starter website, owner invitation
  provisioned --> onboarding_in_progress: invitation accepted
  onboarding_in_progress --> content_submitted: required fields complete
  content_submitted --> theme_selected
  theme_selected --> generation_queued
  generation_queued --> generated
  generated --> auto_qa
  auto_qa --> human_review: flags or sample selected
  auto_qa --> awaiting_customer_approval: clean
  human_review --> changes_requested: issues found
  human_review --> awaiting_customer_approval: approved
  changes_requested --> content_submitted: customer updates
  awaiting_customer_approval --> changes_requested: customer asks for changes
  awaiting_customer_approval --> awaiting_domain: approved
  awaiting_domain --> domain_verified
  domain_verified --> published
  published --> handover_complete: handover checklist complete
  handover_complete --> care
  care --> [*]
```

Notes:

- `awaiting_customer_approval` is an additional gate required by the rule that customers approve important generated content. It sits between the 15 confirmed steps (after quality checks, before domain configuration). Doc 04 currently models it as a `production_state` enum value; under ADR-0009 it becomes a stage of the template, defined in Phase 3 step 2.
- `theme_selected` can occur at quote time (the quote already includes a theme). The state remains explicit so onboarding can change it.
- Legal transitions are enforced in the database for the pinned template version (ADR-0009). Illegal transitions are rejected and logged.
- A project can be paused (`on_hold` flag with reason, for example waiting on customer for more than a set time) without changing state.
- Spine mapping: `lead` is Lead; `quoted` is Quoted; `payment_verified` is Funded; `provisioned` to `content_submitted` is onboarding; `theme_selected` to `generated` is In production; `auto_qa` and `human_review` are Internal review; `awaiting_customer_approval` is Client approval; `awaiting_domain` to `handover_complete` is Handover then Delivered; `care` covers hosting and renewals.

## 3. The 15 steps mapped

| # | Step ([Confirmed]) | State(s) | Actor | Automation | Output |
|---|--------------------|----------|-------|------------|--------|
| 1 | Customer registration | `provisioned`, then invitation accepted (ADR-0009: was `registered`) | EDS staff or system, then customer | Provisioning creates the business, starter website and owner invitation; the owner accepts | Business, starter website and user |
| 2 | Package selection | `lead` to `quoted` (ADR-0009: was `package_selected`) | Customer with EDS staff | Lead intake from the EDS website; staff create the quote with the quote engine | Quote |
| 3 | Business onboarding | `onboarding_in_progress` | Customer | Guided forms, validation | Business profile |
| 4 | Business information collection | same | Customer | Industry-specific form schema | Structured data |
| 5 | Content and image submission | `content_submitted` | Customer | Upload validation, image processing | Media assets, text |
| 6 | Payment verification | `payment_pending` to `payment_verified` | System | Webhook and verification API | Paid order, entitlements |
| 7 | Theme selection | `theme_selected` | Customer | Compatibility report | Pinned theme version |
| 8 | Website configuration | `generation_queued` | System | Blueprint expansion into pages and sections | Draft site structure |
| 9 | Website generation | `generated` | System | Content mapping, optional AI drafts | Draft pages |
| 10 | Automated quality checks | `auto_qa` | System | Check suite below | QA report |
| 11 | Human review where necessary | `human_review` | Operator | Queue with risk-based sampling | Decision and notes |
| 12 | Domain configuration | `awaiting_domain` to `domain_verified` | Customer, operator | DNS polling, Vercel verification | Active domain |
| 13 | Website publication | `published` | System, operator | Snapshot, activation, cache invalidation | Live site |
| 14 | Customer notification | `published` | System | Email and in-app | Notification |
| 15 | Customer handover | `handover_complete` | System, support | Guided tour, documentation, ownership statement, handover checklist (deliverables, export available, domain status, sign-off) | Delivered project, moves to care |

Under ADR-0009, step 1 (account creation through invitation) normally follows payment verification (step 6), because automatic provisioning runs on the Funded gate. **D-56 decided (23 Dec 2026):** staff may also provision early, as an audited staff action, so onboarding can start before payment; the `business_provisioned` event and the audit record mark it `early`. **Generation and publication never start before payment verification**; this is now the Funded gate, **[Confirmed, ADR-0009]** and enforced in the database transition rules.

### Provisioning (implemented, Phase 3 step 3)

Provisioning is a staff action in EDS Admin (Projects). After Phase 6 the same steps run on verified payment.

1. **Project.** An operator creates the project (`launch_package` or `custom_website`) and is its accountable owner, or opens an existing project.
2. **Business.** `provision_business` creates the client's business (status `prospect`, no members yet), links it to the project once and records the owner invitation. Staff choose the industry, business name, web name (slug) and contact details.
3. **Starter website.** Staff choose an Essential theme for the industry and one of its palettes; the server creates the draft from the industry blueprint. Every section starts unapproved, so nothing can be published by accident. If this step fails, the project page offers to create it again.
4. **Invitation.** When the server holds the Supabase service role key (`SUPABASE_SERVICE_ROLE_KEY`), Supabase Auth creates the owner's account and emails the link, and the outcome is recorded (`sent`, `existing_account` or `failed`). Without the key the invitation is **recorded, not sent**, and EDS Admin says so; nothing pretends an email went out. Staff can resend, or replace the invitation with a corrected address and a reason, until the owner joins. Invitations expire after 14 days; a send extends that.
5. **Acceptance.** The link lands on `/auth/callback` on the app host, which verifies it, signs the owner in, accepts every open invitation for that **confirmed** address and asks the owner to choose a password (`/welcome`). An address that already had an account is connected at its next sign-in. The owner meets a working starter website, not an empty dashboard.

Provisioning does not move the project between stages; stage changes stay with `transition_project` and its rules.

Supabase project settings this needs (outside the code): sign-ups disabled; the "Invite user" email template's link set to `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=invite`; and the app host's `/auth/callback` in the allowed redirect URLs.

## 2a. Custom website template (ADR-0009)

EDS's current process for custom websites, run on the engine:

```mermaid
stateDiagram-v2
  [*] --> lead
  lead --> discovery: discovery call
  discovery --> proposal: proposal with custom lines and payment schedule
  proposal --> accepted: client accepts
  accepted --> deposit_paid: deposit verified by backend only
  deposit_paid --> design
  design --> design_approval
  design_approval --> design: changes requested
  design_approval --> build: approved, may trigger milestone invoice
  build --> internal_review
  internal_review --> build: issues found
  internal_review --> client_review
  client_review --> build: changes requested
  client_review --> launch: approved
  launch --> delivered: handover checklist complete
  delivered --> care
  care --> [*]
```

- By default the site is built on the engine with a **bespoke Exclusive theme** (doc 07) and new versioned section types where needed; the client gets the full Website Manager.
- At `proposal`, the project records the **"engine or code" decision** against a written checklist (contents open, D-51). A bespoke-code project uses the same stages, delivers code to the client's own repository and gets a project portal.
- Out-of-scope requests at any review become priced change requests.
- Keys are implemented as written, plus `cancelled` and `closed` terminal stages. Spine mapping: `discovery` is Qualified, `proposal` is Quoted, `deposit_paid` is Funded, `design` and `build` are In production, `design_approval` and `client_review` are Client approval, `launch` is Handover.

## 4. Website generation (configuration, not coding)

```mermaid
flowchart TB
  Blueprint[Industry blueprint] --> Expand
  Answers[Onboarding answers] --> Expand
  Media[Uploaded media] --> Expand
  Theme[Pinned theme version] --> Expand
  Expand[Expand blueprint into pages and sections] --> Map[Map answers to section content]
  Map --> Gaps[Detect gaps: required content missing]
  Gaps --> Draft[Optional drafting assistance for approved text slots]
  Draft --> Validate[Validate against section schemas]
  Validate --> DraftSite[Draft website]
```

1. **Blueprint expansion:** creates the five standard pages and the landing page with sections, using the industry blueprint (doc 07) and the customer's selections.
2. **Mapping:** business name, description, hours, contact, WhatsApp, social links and catalogue items fill their sections directly.
3. **Gap detection:** sections whose required content is missing are marked incomplete. They are either hidden (if optional), filled with neutral, clearly marked placeholder guidance (for example "Add your first product"), or block the quality checks (if required).
4. **Drafting assistance (optional, AI):** only for narrow slots such as a short "about" paragraph, SEO description and landing page headline suggestions. Rules:
   - The prompt contains only customer-supplied facts. The system never asks the model to add qualifications, awards, accreditations, testimonials, prices, statistics or product claims.
   - Output is marked `ai_generated = true` and unpublished until `customer_approved_at` is set.
   - Operators and customers see which text is generated.
   - A post-check scans generated text for numbers, superlatives and claim words not present in the inputs, and flags them for review.
   - Provider choice, cost, data privacy terms and whether customer data may be sent to an external model are open decisions.
5. **Validation:** every section content validates against its schema. Entitlement limits (pages, landing pages, catalogue items) are checked.

## 5. Automated quality checks

| Check key | What it verifies | On failure |
|-----------|------------------|------------|
| `required_sections` | All blueprint-required sections present and complete | Fail, return to onboarding for missing data |
| `required_contact` | A working contact route (phone, WhatsApp or email) exists and formats are valid | Fail |
| `placeholder_text` | No leftover placeholder or guidance text in published pages | Fail |
| `claims_review` | Flags unsupported claims language (awards, "best", "certified", statistics) not marked as customer-supplied | Flag for human review |
| `ai_approval` | All AI-generated content is customer approved | Fail |
| `images_quality` | Minimum resolution, ratio, file size, alt text present | Warn or fail by severity |
| `image_safety` | Upload scan result clean (virus scan and content policy checks, tooling to be chosen). **Until a scanner is chosen (D-37), every image must be approved by EDS staff (ADR-0009)** | Fail |
| `broken_links` | Internal links, WhatsApp link format, social URLs reachable where checkable | Warn or fail |
| `seo_basics` | Unique title and description per page, heading structure, alt text, sitemap, robots | Warn |
| `accessibility_smoke` | Automated checks (contrast, labels, landmarks, tab order basics) | Fail on critical |
| `mobile_render` | Headless render at phone widths without horizontal overflow, layout shift under threshold | Fail |
| `performance_budget` | Page weight and request count within theme budget | Warn |
| `legal_pages` | Privacy notice and cookie or consent text present as required | Fail |
| `entitlement_compliance` | Pages, landing pages, catalogue size and enabled features within purchased entitlements | Fail |
| `domain_readiness` | Domain record exists, DNS configured, SSL active (only gates publication to a custom domain) | Block publication |
| `duplicate_content` | Detects copied template text across many sites (spam and SEO protection) | Flag |

Results are stored in `qa_results`. A single `auto_qa` run produces a score, and the result decides routing.

## 6. Human review: when and how

**[Proposal]** Review is risk-based so that operator capacity scales.

| Trigger | Routing |
|---------|---------|
| Any `fail` severity check that the customer cannot fix | Operator review |
| Claims flags, regulated industries (health, finance, education claims) | Operator review |
| First N sites of each theme version or blueprint change | Operator review (confidence building) |
| Random sample (for example a configurable percentage of clean sites) | Operator review (quality audit) |
| Customer opts for assisted setup (paid) | Operator review |
| High risk score (new account, mismatched payment details, repeated rejected uploads) | Operator review |

A review task shows a compact checklist, the preview, the QA report and the diff of AI-generated text. Operators can approve, edit allowed fields, or request customer changes with templated messages. Operator actions are audited.

## 7. Domain configuration and publication

1. At `awaiting_domain`, the system selects a path based on the customer's choice (EDS-registered domain, customer-supplied domain). Details and constraints are in [14-domain-hosting.md](14-domain-hosting.md).
2. The domain is added to the hosting project, DNS instructions are shown and checked repeatedly (backoff polling), SSL status is tracked.
3. When the domain is `active`, `createPublication` takes an immutable snapshot, `activatePublication` switches the pointer and invalidates the cache, and the customer is notified. Each publication also produces a static bundle that the owner can download (Export my website, ADR-0009; doc 02 section 6.3).
4. If domain setup is delayed, the site can be shared via a **preview URL** (noindex, expiring) so the customer can review, but it is not "published" and not counted toward the published target until the real domain serves it (**[Proposal]**, to be confirmed as the definition of "published" for the 20,000 target).

## 8. Throughput and capacity design

| Concern | Design |
|---------|--------|
| Parallelism | Job runner processes automated steps of many projects concurrently. Each step is idempotent so retries are safe. |
| Assignment | Each project has an accountable staff owner; tasks are assigned by capability. Works for one builder today and a team later (ADR-0009). |
| Operator efficiency | Queue sorted by SLA and risk, bulk actions for common issues, canned messages, keyboard-friendly review UI. |
| Exception handling | Dead-letter list for failed jobs with reason and one-click retry. |
| SLAs | Configurable target duration per template stage and task. Breaches raise alerts and surface in dashboards. SLA values are decided after pilot. |
| Surge handling | Campaign launches may generate many orders in a short time. Generation and image processing are queued with concurrency limits so downstream services (database, image processing, email) are not overloaded. |
| Capacity planning | Operator workload model: orders per day times review rate times minutes per review (see doc 17 for staffing assumptions). Review rate is the lever, and it is reduced by better onboarding forms and clearer templates. |
| Data fixes | Operators fix data through the same validated content services as customers, never by direct database edits. |

## 9. Observability for production

- Per-stage counts by template, age and SLA breaches on the admin dashboard.
- Conversion funnel from lead to paid to published.
- Auto QA failure reasons ranked, to guide improvements to onboarding forms.
- Alerting on queue depth, failure rates and webhook delays.

## 10. Customer communication

| Event | Channel | Content |
|-------|---------|---------|
| Payment verified | Email and in-app | Receipt, next steps |
| Business provisioned | Email | Owner invitation to the Website Manager (ADR-0009) |
| Approval requested | Email and in-app | What to review (version link) and how to approve or request changes |
| Onboarding incomplete after X days | Email | Reminder with direct link |
| Preview ready | Email and in-app | Preview link and approval request |
| Changes requested | Email | Specific items to fix |
| Domain action needed | Email and in-app | Instructions and help link |
| Published | Email and in-app | Live link, handover guide, ownership statement |
| Failure requiring EDS action | Internal alert | Operator queue item |

Reminder intervals and SLA statements are configuration, not code, and must not promise delivery times before the pilot measures them.

Emails go through the `EmailSender` interface with Resend as provider (D-30). Until the EDS-owned Resend account exists, messages land in a visible outbox marked "not sent" (ADR-0009).
