# ADR-0007: Phase 2 theme system architecture and scope

**Status:** Accepted (Phase 2, first increment). See [ADR-0009](0009-product-direction-and-delivery-workflow.md): the catalogue and sample previews become the engine's public showcase linked from the EDS website; the zero-client-JavaScript rule is reaffirmed (a script budget needs a later ADR); a purchased theme's licence continues in the client's website export.

## Context

Doc 07 defines themes as presentation layers over a shared content model. Doc 18 scopes Phase 2
to the content model and section library, the theme contract and registry, a tenant renderer with
preview, six industry blueprints, the first Essential themes, a catalogue UI, compatibility
reports, theme switching on a draft, a customisation panel and quality-gate tooling.

## Decisions

### 1. Packages and boundaries

| Package | Responsibility | May depend on |
|---------|----------------|---------------|
| `@eds/content-model` | Versioned Zod schemas for sections, the industry blueprints, brand and display settings, colour and contrast maths, the theme manifest schema, sample content | `zod` only |
| `@eds/theme-kit` | The theme contract (`ThemeDefinition`), token resolution, base section renderers, layout shells, base CSS, `SiteView` | `content-model`, `react` |
| `themes/*` (`@eds/theme-<key>`) | One package per theme: manifest, palettes, fonts, theme CSS | `content-model`, `theme-kit` |
| `@eds/theme-registry` | The list of themes the platform ships; a React-free manifest entry and a lazy component loader | `themes/*` |
| `@eds/domain-themes` | Catalogue sync, compatibility planning, theme switching, brand settings | `db`, `content-model` |
| `@eds/domain-content` | Draft website creation from a blueprint, loading a renderable site, content hashing | `db`, `content-model` |

Themes never import database code (doc 05 rule 4), so a theme renders in a test with no infrastructure.

### 2. Rendering

- Every section is a **React Server Component**. Themes ship **no client JavaScript**; the
  mobile navigation is a wrapping link row, galleries are a CSS grid, FAQs use `<details>`.
  The performance budget (JavaScript bytes = 0 on first load) is enforced by tests.
- Base renderers live in `theme-kit` and emit semantic markup with stable `eds-*` class names.
  A theme controls appearance through **design tokens** (CSS custom properties) and its own CSS,
  and may override any `(section type, variant)` renderer or the layout shell.
- A theme's **manifest** is the contract. It lists which section types and variants the theme
  supports. The renderer enforces it: an unsupported variant falls back to the theme's declared
  fallback, and an unsupported section type is not rendered. The manifest is stored in
  `theme_versions.manifest`, so compatibility reports never load theme code.
- Theme CSS is delivered as a style element hoisted once per page by React. A cacheable
  stylesheet route is a Phase 8 optimisation.
- **Fonts:** themes use system font stacks. Self-hosted web fonts wait for the font licensing
  decision in doc 18 (dependencies for Phase 2); the token model already has font pairings.

### 3. Safety of customer-controlled values

Content, brand settings and display settings are stored as JSON and are **untrusted at render
time**: every section is validated against its schema before rendering, colours must be six-digit
hex values before they reach a CSS variable, and link targets are structured (page, phone,
WhatsApp, email, or an `https` URL), never raw `href` strings. Invalid sections are skipped in
live mode and shown as a notice in preview mode.

### 4. Preview and hostnames

- **Sample previews** (a theme with the industry's sample content) are public pages on the
  marketing host under `/themes/<key>/preview`. They contain only placeholder content.
- **Draft previews** use a **signed, expiring path on a dedicated preview host** (decision D-34).
  The token is an HMAC-SHA256 capability over the website id, an optional trial theme and an
  expiry, signed with `EDS_PREVIEW_SECRET`. Preview responses are `noindex` and `no-store`.
- Tenant hostnames still return 404. Serving a published site needs publication snapshots
  (Phase 3) and the domain records (Phase 4); the renderer is ready for them.

### 5. Data model and write paths

Migration `0700` adds `themes`, `theme_versions`, `websites`, `website_pages` and `page_sections`.

- Tenants have **read-only** access to their own website rows. In this phase, writes happen
  through the service layer (`domain-content`, `domain-themes`) after an application role check;
  customer-facing editing with its own policies arrives with the Website Manager (Phase 3).
- A trigger on `websites` enforces at the database that a theme can only be selected when its
  version is published and, for Premium and Exclusive tiers, the business holds the
  `theme:<key>` entitlement. This holds for every code path, including the service role.
- Theme versions are immutable once released (only `status` changes), and status changes follow
  a fixed lifecycle and are audited.
- Pages and sections carry no theme-specific fields. `page_sections.variant` is the only column
  a theme switch may change besides the website's theme, brand and display settings, and the
  displaced variant is kept in `variant_history` so switching back restores it.

### 6. Deviations from docs 04, 07 and 18 (deliberate)

1. **Twelve Essential themes in this increment** (two per industry), not eighteen. Premium
   themes need priced products from Phase 5, and doc 07 already ties the quality gate to a design
   review. Premium gating is implemented and tested with fixture themes.
2. **No `theme_section_support`, `theme_migrations` or `theme_purchases` tables yet.** Section
   support is derived from the manifest; theme migrations are needed at the first major theme
   version; theme purchases are entitlements (`theme:<key>`).
3. **No editor definitions** in the content model. They are generated for the Website Manager in
   Phase 3, which is the first consumer.
4. **Catalogue tables** (`catalog_categories`, `catalog_items`) and **media tables** are Phase 3.
   The renderer takes a catalogue and an image resolver as inputs; sample previews supply both.
5. **Storybook-style catalogue screenshots** are replaced by a live responsive preview (phone,
   tablet and desktop widths), which cannot go stale.
6. **Contact form section** (`contact_form`) is added to the vocabulary because the Retail and
   Education blueprints need a general enquiry form (doc 07 allows explicit versioned additions).
7. **Accessibility gate:** automated checks (axe-core in jsdom, plus palette contrast tests)
   are in CI. Keyboard review, screen-reader review, a throttled-device performance run and the
   design review remain human gates that the report lists explicitly.

### 7. New dependencies

Runtime: none (React and Zod are already in use). Development only, in `@eds/theme-quality`:
`axe-core` and `jsdom`, because the quality gate requires automated accessibility checks.

## Consequences

- Adding a theme is mostly data (a manifest, palettes and CSS); adding a section type is a
  schema, a renderer and one registry entry, and the test suite then covers it in every theme.
- Every rule that protects a customer or the commercial model is enforced at the database and
  tested, not only in the UI.
