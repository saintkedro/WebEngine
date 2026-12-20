# 07. Theme Architecture

**Status:** Proposal. Requirements are **[Confirmed]** from the master instruction unless marked otherwise.

## 1. Principle

Themes are reusable design systems, not independent websites. A website is **content plus settings** rendered by a **pinned theme version**. Changing the theme changes presentation only.

```mermaid
flowchart LR
  Content[Business content and catalogue] --> Renderer
  Settings[Brand and display settings] --> Renderer
  Blueprint[Industry blueprint] --> Renderer
  ThemeVersion[Pinned theme version] --> Renderer
  Renderer[Tenant renderer] --> Html[Published HTML]
```

| Question | Answer |
|----------|--------|
| What do we recommend? | A typed theme contract. Each theme is a package in `themes/` that exports a manifest, design tokens, layout shells and a registry mapping `(section_type, variant)` to React components. Content is validated by shared section schemas in `packages/content-model`. |
| Why? | The brief requires switching themes without data loss and customer-safe customisation. A shared content model makes themes interchangeable by construction. |
| Alternatives | Per-customer forked templates (cannot be upgraded, unmaintainable at scale). Database-stored HTML templates edited by staff (flexible, but weak typing, harder QA and security review). A visual page builder (explicitly outside the product boundary). |
| Cost | A substantial up-front investment in the section library and theme contract before the first theme ships. Each additional theme is cheaper because it reuses the content model. |
| Risks | The shared section vocabulary may constrain distinctive designs. Mitigation: themes may offer several variants per section type, and the vocabulary grows by explicit versioned additions. |

## 2. Theme package contract

```
themes/retail-fashion-<key>/
  manifest.ts          Metadata and capabilities
  tokens.ts            Default design tokens and allowed customisation ranges
  layouts/             Layout shells: home, inner, landing
  sections/            Renderers keyed by section type and variant
  components/          Theme-specific building blocks
  previews/            Screenshots and sample content for the catalogue
  migrations/          Transformers from or to other theme versions (optional)
  tests/               Rendering, accessibility and snapshot tests
```

### Manifest (stored in `theme_versions.manifest`)

| Field | Meaning |
|-------|---------|
| `id`, `key`, `name`, `description` | Identity. |
| `industry` | Primary industry. A theme can list secondary industries. |
| `tier` | `essential`, `premium`, `exclusive`. Commercial class only. The price comes from the pricing engine through `commercial_product_id`. |
| `version` | Semantic version. Breaking changes to supported sections require a major bump. |
| `engineVersionRange` | Compatible versions of the content model and renderer. |
| `layouts` | Available layout shells and which page kinds they serve. |
| `sections` | Supported section types, with variants and constraints (for example max items). |
| `tokens` | Colour roles, font stacks, spacing scale, radius, shadows. |
| `customisation` | Which tokens customers may change and the permitted values (see section 5). |
| `features` | Feature keys the theme can display (for example `booking_cta`, `menu`, `property_filters`). Used for compatibility with purchased add-ons. |
| `requiredSections` | Minimum set for each page blueprint slot. |
| `media` | Required image ratios and minimum sizes, so uploads are validated up front. |
| `performance` | Budget: maximum JavaScript on first load, image count guidance. |
| `status` | `draft`, `published`, `unpublished`, `retired`. |

## 3. Shared section vocabulary

The section vocabulary is the integration layer between content and themes. Initial section types (extended per industry):

| Group | Section types |
|-------|---------------|
| Core | `hero`, `rich_text`, `image_text`, `feature_list`, `gallery`, `testimonials`, `faq`, `cta_banner`, `contact_block`, `map_hours`, `social_links` |
| Catalogue | `item_grid`, `item_list`, `featured_items`, `category_tabs`, `price_list` |
| Retail and Fashion | `collection_showcase`, `lookbook`, `whatsapp_order_cta` |
| Restaurants and Food | `menu`, `specials`, `reservation_form`, `food_gallery` |
| Real Estate | `property_grid`, `property_detail`, `agent_card`, `property_enquiry_form` |
| Professional Services | `service_list`, `team_profiles`, `credentials`, `portfolio`, `consultation_form` |
| Schools and Education | `programmes`, `admissions_steps`, `facilities`, `staff_directory`, `application_cta`, `calendar_notices` |
| Hotels and Hospitality | `room_list`, `amenities`, `offers`, `booking_enquiry_form` |
| Landing | `landing_hero`, `offer_details`, `benefits`, `landing_cta`, `landing_form` |

Each section type has a versioned Zod schema, a default content template per industry (empty, with guidance text, never invented claims), and an editor definition used to generate the Website Manager form (this is what keeps customer editing constrained and consistent).

## 4. Industry blueprints

An **industry blueprint** defines the five standard pages and the landing page slot, and the recommended section order. Blueprints belong to the content layer, not the theme, so switching themes does not change the page structure.

| Industry | Default five pages | Landing page focus | Primary conversion |
|----------|--------------------|--------------------|--------------------|
| Retail and Fashion | Home, About, Products (with categories), Lookbook or Gallery, Contact | A featured product or seasonal offer | WhatsApp order or product enquiry |
| Restaurants and Food | Home, About, Menu, Gallery, Contact and Reservations | A special offer, catering or event | Reservation or order enquiry, call |
| Real Estate | Home, About and Agents, Properties, Featured or Gallery, Contact | A specific development or listing | Property enquiry |
| Professional Services | Home, About and Team, Services, Portfolio or Credentials, Contact and Consultation | One service or consultation offer | Consultation request |
| Schools and Education | Home, About, Programmes and Admissions, Facilities and Gallery, Contact and Apply | Admissions drive for a term or programme | Admission enquiry or application call to action |
| Hotels and Hospitality | Home, Rooms, Amenities and Gallery, Offers and Location, Contact and Booking Enquiry | A seasonal offer or event package | Booking enquiry |

**[Assumption]** These blueprints are starting proposals. Real customers and pilot businesses will refine them. Page counts follow the flagship package (five pages, plus a separate landing page). Each blueprint slot has a `blueprint_key` stored on `website_pages`, which lets theme migration and production automation find the right page without relying on slugs.

Conversion journeys are expressed as the section sequence and form type per page. For example, the Real Estate journey is: Home (featured properties) leads to Property list, which leads to Property detail section with enquiry form, which creates an `enquiries` row of type `property` and a WhatsApp deep link. The detailed journeys are in [09-customer-journey.md](09-customer-journey.md) (visitor journeys section).

## 5. Customisation model

Customers can only change what the pinned theme's `customisation` block allows.

| Setting | Allowed | Prevented |
|---------|---------|-----------|
| Logo | Upload (validated ratio, size, format), placed in theme-defined logo slot. | Arbitrary positioning or scaling. |
| Brand colours | Choose from the theme's palette presets, or pick a primary and accent within limits. The system computes derived roles and **enforces WCAG contrast ratios**, rejecting combinations that fail. | Free-form colour on any element. |
| Typography | Choose among two or three font pairings approved by the theme. | Arbitrary font upload or URLs. |
| Imagery | Select from the media library for slots defined in sections. Focal point selection. | Raw CSS backgrounds. |
| Homepage sections | Reorder, show or hide optional sections within the theme's constraints. Required sections cannot be removed. | Adding unsupported section types. |
| Display preferences | Density options, header style from a short list, button shape if the theme provides it. | Layout overrides. |

Exclusive themes may add a documented, EDS-delivered customisation service (a professional service product in the catalogue). Those changes are made by EDS staff as theme variants, not by customers.

## 6. Catalogue and tiers

| Tier | Commercial rule | Typical differentiation |
|------|-----------------|-------------------------|
| Essential | Included in the flagship package at no additional charge. | Solid layouts, standard section variants. |
| Premium | Paid, through the pricing engine. Product category `premium_theme`. | More distinctive layouts, additional section variants, motion, specialised components. |
| Exclusive | Higher price, selected industries or customers. May include customisation service. | Bespoke variants, additional page templates. |

**[Confirmed]** Initial catalogue: six industries, at least three themes each, mix of free and premium, subject to design quality.

**[Proposal]** Target of 18 launch themes: per industry two Essential and one Premium, then add Exclusive themes after pilot. Theme names are working titles only and are decided with the design team. Delivery order should follow expected customer demand (retail and restaurants first is an assumption to validate).

### Theme quality gate before publication

1. Renders every supported section with realistic and edge-case content (very long text, missing image, one item, fifty items).
2. Meets performance budget on a throttled mobile profile.
3. Passes automated accessibility checks and manual keyboard review.
4. Passes a contrast check for all palette presets.
5. Provides screenshots at phone, tablet and desktop widths for the catalogue.
6. Reviewed by design lead and product owner.

## 7. Compatibility and switching

### 7.1 Compatibility checks

For a website W with draft content and a target theme version T, `planThemeSwitch` produces a **SwitchPlan** without writing anything:

| Check | Outcome |
|-------|---------|
| Required sections for each page blueprint slot exist in T | Pass, or fail with reason. |
| Every section used by W is supported by T (type and variant) | Supported, replaced by a declared fallback variant, or unsupported (blocks the switch unless the customer chooses to hide that section). |
| Feature keys used by W (for example booking CTA) are supported by T | Warn if the feature would not display. |
| Customer's entitlements include T (Essential, or purchased Premium or Exclusive) | Allow preview anyway, block apply until purchase. |
| Brand settings valid under T | Convert logo, map colours to nearest palette preset, keep custom primary if within T's limits, else report. |
| Media meets T's ratio and size needs | Warn and offer focal point selection. |

### 7.2 Switch flow

```mermaid
sequenceDiagram
  participant C as Customer
  participant M as Website Manager
  participant T as ThemeService
  participant P as PublicationService

  C->>M: Choose theme to try
  M->>T: planThemeSwitch(website, target)
  T-->>M: SwitchPlan with report
  M-->>C: Preview of draft content in new theme plus report
  alt premium and not owned
    C->>M: Purchase (pricing and payment flow)
  end
  C->>M: Apply theme to draft
  M->>T: applyThemeSwitch(plan)
  T->>T: Update draft theme version and settings only
  C->>M: Review draft and publish
  M->>P: createPublication then activate
  Note over P: Live site keeps old theme until activation
```

Guarantees:

1. **No content mutation:** `applyThemeSwitch` writes only `websites.theme_version_id`, `brand_settings` and `display_settings`. Section content, catalogue items, media, enquiries and settings are untouched. Where a fallback variant replaces an unsupported variant, the **variant key** on the section may change, but its content does not. The original variant is stored in `page_sections.variant_history` (or equivalent) so switching back restores it.
2. **Reversibility:** the customer can switch back to the previous theme version while it is still in the draft state.
3. **Published site preserved:** the active publication is an immutable snapshot with its own pinned theme version. It stays live until the new publication is activated.
4. **Tested:** a switch test suite takes a rich fixture site in each industry, switches between every pair of themes in that industry, and asserts content equality before and after (a content hash on all content tables).

### 7.3 Theme version upgrades

- Theme patches and minors roll out to websites automatically on their next publication, or immediately for security and accessibility fixes (EDS-initiated republish job).
- Major versions require a migration transformer (`theme_migrations`) and are opt-in for the customer or applied by EDS in batches after QA.
- Retired themes keep rendering existing sites for a documented support period. They cannot be newly selected.

## 8. Rendering and performance

- Tenant pages are server-rendered from the published snapshot and cached at the CDN.
- Theme JavaScript is minimised. Most sections are server components. Interactivity (galleries, forms) is loaded per section.
- Images use pre-generated variants with width and height known at render time to prevent layout shift.
- Fonts are self-hosted from the theme package with `font-display: swap` and subsetting. No third-party font requests (privacy and speed).
- Third-party scripts are not allowed in themes. Analytics, if enabled, is a first-party or privacy-conscious snippet controlled by EDS.

## 9. Admin operations

Administrators (see FR-ADM-03) create and configure themes through the admin interface backed by the `themes` and `theme_versions` tables:

1. Theme **code** is released by developers as a package version in the repository and deployed with the application.
2. A release script reads the package manifest and creates or updates the `theme_versions` record (status `draft`).
3. Administrators attach catalogue data (description, industry, preview images, tier, pricing product) in the admin interface and publish the version.
4. Publishing a theme makes it selectable. Unpublishing stops new selections but never changes existing sites.

**Decision needed:** whether EDS staff are allowed to publish theme *code* without a developer release. The recommendation is no: only catalogue metadata and pricing are editable at runtime.
