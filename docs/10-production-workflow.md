# 10. Website Production Workflow

**Status:** Proposal. The 15-step workflow is **[Confirmed]** from the master instruction. The state machine, quality checks and throughput design are proposals.

## 1. Principles

1. EDS does not hand-build thousands of unrelated sites. A website is produced by **configuring** a theme, an industry blueprint and the customer's content.
2. Automation does the repeatable work. Humans handle exceptions, risk and domain assistance.
3. Nothing is invented. Generated copy uses only facts the customer supplied, and customers approve important generated content before publication.
4. Every transition is explicit, logged and reversible where possible.

## 2. State machine

```mermaid
stateDiagram-v2
  [*] --> registered
  registered --> package_selected
  package_selected --> payment_pending
  payment_pending --> payment_verified: verified by backend only
  payment_pending --> cancelled: expired or abandoned
  payment_verified --> onboarding_in_progress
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
  published --> handover_complete
  handover_complete --> [*]
```

Notes:

- `awaiting_customer_approval` is an additional gate required by the rule that customers approve important generated content. It is a dedicated value in the `production_state` enum in [04-database-schema.md](04-database-schema.md) and sits between the 15 confirmed steps (after quality checks, before domain configuration).
- `theme_selected` can occur at quote time (the quote already includes a theme). The state remains explicit so onboarding can change it.
- Legal transitions are enforced in one function. Illegal transitions are rejected and logged.
- A job can be paused (`on_hold` flag with reason, for example waiting on customer for more than a set time) without changing state.

## 3. The 15 steps mapped

| # | Step ([Confirmed]) | State(s) | Actor | Automation | Output |
|---|--------------------|----------|-------|------------|--------|
| 1 | Customer registration | `registered` | Customer | Account, business record | Business and user |
| 2 | Package selection | `package_selected` | Customer | Quote engine | Quote |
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
| 15 | Customer handover | `handover_complete` | System, support | Guided tour, documentation, ownership statement | Closed job |

The order of steps 6 and 3 to 5 is flexible: customers can start onboarding before payment is verified if EDS chooses to allow it, but **generation and publication never start before payment verification** (**[Proposal]** rule enforced in `transition()`).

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
| `image_safety` | Upload scan result clean (virus scan and content policy checks, tooling to be chosen) | Fail |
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
3. When the domain is `active`, `createPublication` takes an immutable snapshot, `activatePublication` switches the pointer and invalidates the cache, and the customer is notified.
4. If domain setup is delayed, the site can be shared via a **preview URL** (noindex, expiring) so the customer can review, but it is not "published" and not counted toward the published target until the real domain serves it (**[Proposal]**, to be confirmed as the definition of "published" for the 20,000 target).

## 8. Throughput and capacity design

| Concern | Design |
|---------|--------|
| Parallelism | Job runner processes many production jobs concurrently. Each step is idempotent so retries are safe. |
| Operator efficiency | Queue sorted by SLA and risk, bulk actions for common issues, canned messages, keyboard-friendly review UI. |
| Exception handling | Dead-letter list for failed jobs with reason and one-click retry. |
| SLAs | Configurable target duration per state. Breaches raise alerts and surface in dashboards. SLA values are decided after pilot. |
| Surge handling | Campaign launches may generate many orders in a short time. Generation and image processing are queued with concurrency limits so downstream services (database, image processing, email) are not overloaded. |
| Capacity planning | Operator workload model: orders per day times review rate times minutes per review (see doc 17 for staffing assumptions). Review rate is the lever, and it is reduced by better onboarding forms and clearer templates. |
| Data fixes | Operators fix data through the same validated content services as customers, never by direct database edits. |

## 9. Observability for production

- Per-state counts, age and SLA breaches on the admin dashboard.
- Conversion funnel from payment to published.
- Auto QA failure reasons ranked, to guide improvements to onboarding forms.
- Alerting on queue depth, failure rates and webhook delays.

## 10. Customer communication

| Event | Channel | Content |
|-------|---------|---------|
| Payment verified | Email and in-app | Receipt, next steps |
| Onboarding incomplete after X days | Email | Reminder with direct link |
| Preview ready | Email and in-app | Preview link and approval request |
| Changes requested | Email | Specific items to fix |
| Domain action needed | Email and in-app | Instructions and help link |
| Published | Email and in-app | Live link, handover guide, ownership statement |
| Failure requiring EDS action | Internal alert | Operator queue item |

Reminder intervals and SLA statements are configuration, not code, and must not promise delivery times before the pilot measures them.
