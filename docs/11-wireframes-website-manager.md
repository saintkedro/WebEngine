# 11. EDS Website Manager: Wireframe Descriptions

**Status:** Proposal for design review. These are low-fidelity structural descriptions, not visual designs. Visual design follows the EDS design system ([05-application-modules.md](05-application-modules.md) section 7).

**Users:** small business owners, often on a phone, with limited technical knowledge. **[Confirmed]** Mobile-first, simple language, clear calls to action.

**Amended by [ADR-0009](decisions/0009-product-direction-and-delivery-workflow.md) (21 December 2026):** the Website Manager is a **client deliverable** for launch-package and custom clients alike. Owners arrive by **invitation** (no public sign-up) to a working starter website. The dashboard is made of **modules shown by project type and entitlements**; every client sees their project timeline and approvals, and every owner can **export their website**. Bespoke-code and app clients get the project portal modules only (section 2.17). New screens are 2.15 to 2.18.

## 1. Global shell and principles

### Mobile layout (primary)

```
+------------------------------+
| [Logo] Business name    [?]  |  top bar: business switcher (if several), help
+------------------------------+
| (screen content)             |
|                              |
|                              |
+------------------------------+
| Home | Content | Shop | Mail |  bottom navigation (44px+ targets)
|                       | More |
+------------------------------+
```

Bottom navigation: **Home**, **Content** (pages and landing page), **Shop** (products and services; labelled by industry, for example Menu, Properties, Rooms, Programmes), **Enquiries**, **More** (Business profile, Themes, Domain and hosting, Add-ons, Orders, Support, Account, and from ADR-0009 **Project** and **Export my website**).

Modules (ADR-0009): the navigation shows only the modules that apply to the business's project type and entitlements. Engine-built sites (launch package, custom websites on the engine) get the full set above. Bespoke-code and app projects get Home, Project, Invoices and Support.

### Desktop and tablet

Left sidebar with the same sections, content area up to a comfortable reading width, persistent "Preview" and "Publish" actions in the header.

### Principles applied everywhere

1. One primary action per screen.
2. Plain language ("Your website is live", not "Deployment active").
3. Draft and published are always visible: a banner shows "You have unpublished changes" with **Preview** and **Publish**.
4. Every destructive action asks for confirmation and explains what will happen.
5. Locked features show what they are, the current price (from the pricing service), and a **Request upgrade** or **Buy** action, never a dead button.
6. Every form saves progress, shows inline validation, works with poor connectivity (retry, offline-safe drafts for text).
7. Help: contextual tips, short guides, support link with WhatsApp where EDS offers it.

## 2. Screens

### 2.1 Dashboard (Home)

```
+------------------------------------+
| Good morning, <first name>         |
| [ Your website is LIVE ]  badge    |
| www.example.ng            [Open]   |
+------------------------------------+
| [ site preview thumbnail ]         |
| Theme: <name>   Pages: 5 + 1 landing|
| [Preview]            [Edit content]|
+------------------------------------+
| Needs attention                     |
|  - 2 new enquiries         [View]  |
|  - Domain expires in 45 days [Renew]|
|  - 3 unpublished changes  [Publish]|
+------------------------------------+
| Hosting: Active until <date>        |
| Domain:  <name> active, SSL on      |
| Landing page: Published             |
+------------------------------------+
| Recent enquiries (3)         [All] |
| Support: help article  [Contact us]|
+------------------------------------+
```

Data shown (FR-MGR-01): business name, website address, publication status, current theme, preview, page count, landing page status, hosting status, domain expiry, subscription and renewal status, recent enquiries, support information. During production before publication the dashboard shows a **progress timeline** (the client-visible labels of the project's workflow template stages, ADR-0009) in place of the live site card, any approval waiting for the customer, and any action the customer must take.

### 2.2 Business profile

```
Business profile
[Logo upload / replace]   (shows size and format guidance)
Business name*            [___________]
Short description         [___________]  (character guide)
Industry                  (read only; contact support to change)
Phone / WhatsApp number*  [___________]  (format check, test link)
Email for enquiries*      [___________]
Address                   [___________]
Opening hours             [Mon 08:00-18:00 ...] (per-day editor, "closed" toggle)
Social links              Facebook / Instagram / X / TikTok / LinkedIn / YouTube (URL checks)
                                [Save draft]
```

Notes: changes appear in the draft site immediately and go live on publish. Required contact fields are validated because the quality check requires a working contact route.

### 2.3 Pages list (Content tab)

```
Content
 Website pages                 5 of 5 used
  Home        Published    [Edit]
  About       Draft changes[Edit]
  Menu        Published    [Edit]
  Gallery     Published    [Edit]
  Contact     Published    [Edit]
 [ + Add page ] (locked, shows price and Buy)  
 Marketing landing page        1 of 1 used
  "Weekend lunch offer" Published [Edit]  
```

Landing pages are listed separately from standard pages (they do not count toward the five).

### 2.4 Page editor (section-based)

```
Editing: About             [Preview] [Save draft]
+------------------------------------+
| Section 1: Hero            [v] [..]|  reorder via move up/down (drag optional)
|  Headline    [______________]      |
|  Image       [thumb] [Replace]     |
+------------------------------------+
| Section 2: Our story       [v] [..]|
|  Text        [rich text: bold,list]|
+------------------------------------+
| Section 3: Gallery      [Hide]     |
|  [img][img][img] [ + Add images ]  |
+------------------------------------+
| [ + Add section ]  (only types the theme supports and the page allows)
```

Constraints:

- Editors are generated from section schemas. Customers edit **content**, not layout.
- Rich text is limited (bold, italic, lists, links). No raw HTML.
- Image slot guidance shows required ratio and offers a focal point picker.
- Required sections cannot be removed. Optional sections can be hidden.
- Sections marked AI-drafted show a **Review and approve** state that must be cleared before publish.
- Alt text field with prompt "Describe this image for people who cannot see it".

### 2.5 Media library

Grid of uploaded images with usage indicators ("used on 2 pages"), upload (camera or gallery on mobile), replace, delete (blocked or warned if in use), storage meter if a limit applies. Upload errors state the reason ("This file is a PDF; please upload JPG, PNG or WebP").

Until a malware scanning tool is chosen (D-37), each new image shows **"Waiting for EDS approval"** and cannot be published or exported until an EDS staff member approves it (ADR-0009). The draft preview shows it with that label.

### 2.6 Products and services (label varies by industry)

```
Products                    12 of 50 used      [ + Add product ]
Search [_______]  Category [All v]
+------------------------------------------+
| [photo] Ankara dress   N<price> Available |  toggle available/unavailable
| [photo] Leather bag    N<price> Unavailable|  edit | delete
+------------------------------------------+
Categories: [Manage categories]
```

Product edit form: name, category, description, price (or "price on request" text), photos (several, ordering, primary), availability, optional attributes appropriate to the industry (sizes, allergens, bedrooms, class level). Entitlement limit meter with upgrade action when near or at limit. Amounts shown here are the **customer's own prices** and are formatted with the `Money` helper.

Industry variants: **Menu** (sections, dishes, dietary labels), **Properties** (status, location, bedrooms, images, agent), **Rooms** (capacity, amenities, images), **Programmes** (level, duration, admissions notes), **Services and team** (service description, profile, credentials as supplied by the customer).

### 2.7 Marketing landing page editor

```
Landing page: <name>     Status: Draft      [Preview] [Publish]
 Offer headline     [____________]     (guidance: one clear promise)
 Supporting text    [____________]
 Hero image         [thumb][Replace]
 Offer details      [bullets/price text]  (typed by customer; never auto-filled)
 Benefits           [3-5 short items]
 Call to action     Button text [Send enquiry v]
 Contact destination  (o) WhatsApp  ( ) Phone  ( ) Enquiry form (email to: ...)
 Dates (optional)   "Offer ends" text
```

A simple **performance snapshot** shows visits and enquiries from this page (privacy-conscious analytics, entitlements may restrict detail).

### 2.8 Enquiries

```
Enquiries     [New 3] [Contacted 5] [Completed 12]   [Export]
Search [____]  Date [Last 30 days v]  Type [All v]
+--------------------------------------------------+
| (new) Ada O.   Property enquiry   Today 10:12    |
| Contacted  Chidi E.  Consultation  Yesterday     |
+--------------------------------------------------+
Detail drawer: name, phone (tap to call or WhatsApp), email (tap to reply),
message, source page, item enquired about, received time, consent text version,
Status [New v Contacted v Completed], private notes (if entitlement),
[Mark as spam]
```

Email notification settings (who receives, immediate or daily digest). Export (CSV) gated by `enquiry_export`, limited to the business's own records, with a note about handling personal data lawfully.

### 2.9 Themes

```
Themes
Current: <name> (Essential)      [Customise]
Filter: Industry [Mine v]  Type [All | Included | Premium | Exclusive]
+-------+ +-------+ +-------+
| thumb | | thumb | | thumb |
| Name  | | Name  | | Name  |
| Included| Premium N<live price>| Exclusive: ask |
| [Preview] [Preview] [Preview]|
+-------+ +-------+ +-------+
Preview screen: your content rendered in the theme (phone/tablet/desktop toggle),
 compatibility report ("2 sections will use a simpler layout; nothing is deleted"),
 [Use this theme] or [Buy and use] -> quotation -> payment
After applying: draft updated, live site unchanged until Publish.
```

Customise panel: logo, brand colour presets (contrast checked), font pairing, header style, homepage sections show/hide and order, display options. A **Reset to theme defaults** action exists.

### 2.10 Domain and hosting

```
Your website address
 www.example.ng    Status: Active    SSL: Secure
 Registered: <date>   Expires: <date>   [Renew]
 Ownership: registered in your name / you control this domain
 [How to move my domain] (documented transfer guide)
Hosting
 Status: Active   Renews: <date>   [Renew]
If setup in progress: step-by-step DNS wizard with copy buttons,
 "Check again", status messages, [Ask EDS to help].
```

### 2.11 Add-ons, orders and renewals

- **Add-ons:** purchased (with status and renewal date) and available (with live price, short benefits, Buy or Request).
- **Orders:** list with receipts and invoices (download), status.
- **Renewals:** upcoming dates, amount and any price-change notice requiring consent (clear accept or decline with consequences explained).
- **Upgrade requests:** form for professional services (content, SEO, custom design) that creates a quote or support ticket.

### 2.12 Support

Create request (category, message, optional screenshot), see status and replies, assigned staff name if applicable, what support is included (read from the support entitlement, not promised in copy), links to guides.

### 2.13 Account and team

Profile, password and sign-in methods, notification preferences, data export request (website download is separate, section 2.16), delete account or business request (owner only, with explanation of consequences and grace period), staff invitations (if `staff_accounts` entitled).

### 2.14 Onboarding wizard (first-time experience)

Steps with progress indicator and "Save and continue later": 1. Business basics, 2. Contact and WhatsApp, 3. Opening hours and location, 4. Social links, 5. Products or services (industry-specific quick add), 6. Logo and photos, 7. Domain choice, 8. Review summary. Each step explains why information is needed. Skipped items become to-do tasks on the dashboard.

Under ADR-0009 the wizard runs after the owner accepts the invitation, on top of the starter website EDS provisioned, so each step updates a site the owner can already preview.

### 2.15 Project timeline and approvals (ADR-0009)

```
Your project: <name>              Stage: Your review
 [x] Payment received
 [x] Design
 [>] Your review           waiting on you since <date>
 [ ] Launch
 [ ] Handover
Waiting for you
 Design v3 (preview link)       [Approve]  [Request changes]
Change requests (1)              [+ New request]
Deliverables                     staging link, documents
Invoices                         deposit paid, milestone 2 due
```

- Stage names are the template's client-visible labels.
- **Approve** records the user, time and exact version (preview checksum or design link). **Request changes** requires a comment.
- Approvals recorded by EDS on the client's behalf (for example from WhatsApp) show **"Recorded by EDS staff"** with the reason.
- Out-of-scope change requests show a price and need the client's acceptance before work starts.

### 2.16 Export my website (ADR-0009)

```
Download your website
 Your published website as files you can host anywhere.
 Latest publication: <date>          [Prepare download]
 Download link expires in <duration> (shown after preparing)
 What is included: pages, styles, images, sitemap.
 Forms will open email or WhatsApp; how to connect a form service [Guide]
```

- Owner only. Never locked behind an add-on. Available while the service is active, for at least 90 days after a subscription lapses, and on request after that.
- Each download is audited; the link is signed and expires.
- The page explains the theme licence: the client may keep using the theme for this business's own website, but not transfer or resell it.

### 2.17 Project portal (bespoke-code websites and apps, ADR-0009)

Home shows the project timeline (2.15), approvals, change requests, deliverables (repository link, staging link, documents), invoices and support. There is no content editor, because the code is delivered to the client's own repository at handover.

### 2.18 Invitation acceptance (ADR-0009)

Opened from the invitation email: business name, who invited them, set a password or continue with a magic link, accept terms, then land on the dashboard. Expired links offer "Ask EDS to resend". There is no public "Create account" screen.

## 3. Key states and error handling

| Situation | Behaviour |
|-----------|-----------|
| No internet or slow network | Local draft retained, clear "not saved yet" state, retry. |
| Publish blocked by quality check | Plain explanation and a button that jumps to the problem field. |
| Over entitlement limit | Block with explanation and the buy option. |
| Session expired | Return to the same screen after sign-in, no data loss. |
| Unpublished changes | Persistent banner, Publish disabled if checks fail, Discard changes available. |
| Restore | "Restore a previous version" for the last N publications. |
| Suspended website | Dashboard explains why and what to do (per EDS policy), editing restricted per policy. |
| Lapsed subscription | Export my website stays available for at least 90 days after the lapse (ADR-0009). |

## 4. Accessibility and localisation

Minimum 16 px text, strong contrast, visible focus, labels not placeholders, large tap targets, plain-English copy structured for translation later, support for low-end Android browsers (progressive enhancement, small bundles).

## 5. Open questions for design

1. Is drag and drop section reordering required on mobile, or are move buttons enough for v1? (Recommendation: move buttons.)
2. How much live preview fidelity is expected while typing versus on demand? (Recommendation: on-demand preview first.)
3. Which languages beyond English are needed at launch? (Unknown.)
4. Do customers need a read-only view of analytics in the base package, or only counts of enquiries? (Recommendation: counts in the base, detail via the analytics add-on.)
