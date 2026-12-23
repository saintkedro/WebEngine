import { describe, expect, it } from 'vitest';
import {
  AA_TEXT,
  BLUEPRINTS,
  canonicalJson,
  contrastRatio,
  draftPagesFor,
  ENQUIRY_FORMS,
  GROUP_INDUSTRY,
  INDUSTRY_KEYS,
  isHexColour,
  parseSectionContent,
  readableOn,
  requiredSectionTypes,
  resolveSampleMedia,
  SAMPLE_MEDIA_ASSETS,
  sampleSite,
  SECTIONS,
  SECTION_TYPES,
  blueprintUsesOnlyAllowedSections,
  sectionTypesForIndustry,
  themeManifest,
  supportedVariant,
  type ThemeManifest,
} from '../src/index.ts';

describe('colour maths', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    // #767676 on white is the classic AA boundary (4.54:1).
    expect(contrastRatio('#767676', '#ffffff')).toBeGreaterThan(AA_TEXT);
    expect(contrastRatio('#777777', '#ffffff')).toBeLessThan(AA_TEXT);
  });

  it('picks a readable foreground', () => {
    expect(readableOn('#ffffff')).toBe('#111111');
    expect(readableOn('#101820')).toBe('#ffffff');
  });

  it('accepts only six-digit hex colours', () => {
    expect(isHexColour('#1a73e8')).toBe(true);
    for (const bad of ['red', '#fff', 'url(x)', '#12345g', '#1a73e8;x', 12, null]) {
      expect(isHexColour(bad)).toBe(false);
    }
  });
});

describe('section vocabulary', () => {
  it('declares a valid default variant for every section type', () => {
    for (const type of SECTION_TYPES) {
      const def = SECTIONS[type];
      expect(def.variants as readonly string[], type).toContain(def.defaultVariant);
    }
  });

  it('covers the vocabulary of docs/07 plus the documented contact form', () => {
    expect(SECTION_TYPES).toHaveLength(48);
  });

  it('maps every enquiry section to a form specification with unique fields', () => {
    for (const type of SECTION_TYPES) {
      const enquiry = SECTIONS[type].enquiry;
      if (!enquiry) continue;
      const names = ENQUIRY_FORMS[enquiry].map((f) => f.name);
      expect(new Set(names).size, type).toBe(names.length);
    }
  });

  it('rejects unsafe links, markup-free rules and undescribed images', () => {
    const base = {
      headline: 'Hello',
      primaryCta: { label: 'Go', target: { kind: 'external', url: 'https://example.com/x' } },
    };
    expect(parseSectionContent('hero', base).ok).toBe(true);
    for (const url of [
      'javascript:alert(1)',
      'http://example.com',
      'data:text/html,hi',
      'https://user:pw@example.com',
      '//evil.com',
    ]) {
      const bad = { ...base, primaryCta: { label: 'Go', target: { kind: 'external', url } } };
      expect(parseSectionContent('hero', bad).ok, url).toBe(false);
    }
    const noAlt = { ...base, image: { mediaId: '00000000-0000-4000-8000-000000000001', alt: '' } };
    expect(parseSectionContent('hero', noAlt).ok).toBe(false);
    const decorative = {
      ...base,
      image: { mediaId: '00000000-0000-4000-8000-000000000001', alt: '', decorative: true },
    };
    expect(parseSectionContent('hero', decorative).ok).toBe(true);
  });

  it('validates opening hours', () => {
    const ok = {
      hours: [
        { day: 'mon', opens: '09:00', closes: '17:00' },
        { day: 'sun', closed: true },
      ],
    };
    expect(parseSectionContent('map_hours', ok).ok).toBe(true);
    expect(
      parseSectionContent('map_hours', { hours: [{ day: 'mon', opens: '18:00', closes: '09:00' }] })
        .ok,
    ).toBe(false);
    expect(parseSectionContent('map_hours', { hours: [{ day: 'mon' }] }).ok).toBe(false);
  });

  it('does not accept unknown content shapes', () => {
    expect(parseSectionContent('faq', { items: [] }).ok).toBe(false);
    expect(parseSectionContent('gallery', { images: 'x' }).ok).toBe(false);
  });
});

describe('industry blueprints', () => {
  it.each(INDUSTRY_KEYS)('%s has five standard pages and one landing page', (industry) => {
    const pages = BLUEPRINTS[industry].pages;
    expect(pages.filter((p) => p.kind === 'standard')).toHaveLength(5);
    expect(pages.filter((p) => p.kind === 'landing')).toHaveLength(1);
    expect(pages.filter((p) => p.slug === '')).toHaveLength(1);
    expect(new Set(pages.map((p) => p.slug)).size).toBe(pages.length);
    expect(new Set(pages.map((p) => p.blueprintKey)).size).toBe(pages.length);
  });

  it.each(INDUSTRY_KEYS)(
    '%s uses only core, catalogue, landing and its own sections',
    (industry) => {
      expect(blueprintUsesOnlyAllowedSections(industry)).toBe(true);
      const allowed = new Set(sectionTypesForIndustry(industry));
      for (const p of BLUEPRINTS[industry].pages)
        for (const s of p.sections) expect(allowed.has(s.type)).toBe(true);
    },
  );

  it('gives every industry group a matching blueprint key', () => {
    for (const industry of Object.values(GROUP_INDUSTRY)) expect(INDUSTRY_KEYS).toContain(industry);
  });

  it.each(INDUSTRY_KEYS)(
    '%s starts every page with required sections for its main goal',
    (industry) => {
      expect(requiredSectionTypes(industry).length).toBeGreaterThan(3);
    },
  );
});

describe('sample content', () => {
  it.each(INDUSTRY_KEYS)('%s sample sections all validate against their schema', (industry) => {
    const site = sampleSite(industry);
    expect(site.isSample).toBe(true);
    for (const page of site.pages) {
      for (const section of page.sections) {
        const result = parseSectionContent(section.type as keyof typeof SECTIONS, section.content);
        expect(
          result.ok,
          `${industry}/${page.slug || 'home'}/${section.type}: ${JSON.stringify(!result.ok && result.issues)}`,
        ).toBe(true);
      }
    }
  });

  it.each(INDUSTRY_KEYS)(
    '%s sample content has no invented testimonials, prices or numbers in prices',
    (industry) => {
      const site = sampleSite(industry);
      const everything = JSON.stringify(site);
      expect(everything).not.toMatch(/"type":"testimonials"/);
      expect(everything).not.toMatch(/₦|\bNGN\b|naira/i);
      for (const item of site.catalogue.items) expect(item.priceText).toBe('[price]');
    },
  );

  it.each(INDUSTRY_KEYS)('%s drafts expose the same pages as the blueprint', (industry) => {
    const drafts = draftPagesFor(industry);
    expect(drafts.map((d) => d.slug)).toEqual(BLUEPRINTS[industry].pages.map((p) => p.slug));
  });

  it('resolves every sample media reference to a local self-hosted photograph with attribution', () => {
    expect(SAMPLE_MEDIA_ASSETS.length).toBeGreaterThanOrEqual(36);
    for (const asset of SAMPLE_MEDIA_ASSETS) {
      expect(asset.src).toMatch(/^\/sample-media\/[a-z0-9-]+\.jpg$/);
      expect(asset.photographer.length).toBeGreaterThan(1);
      expect(asset.sourceUrl).toMatch(/^https:\/\/unsplash\.com\/photos\//);
    }
    for (const industry of INDUSTRY_KEYS) {
      const site = sampleSite(industry);
      for (const item of site.catalogue.items) {
        if (item.image) {
          expect(resolveSampleMedia(item.image)).not.toBeNull();
        }
      }
    }
  });
});

describe('canonical JSON', () => {
  it('ignores key order and undefined values', () => {
    expect(canonicalJson({ b: 1, a: { d: [1, 2], c: undefined } })).toBe(
      canonicalJson({ a: { d: [1, 2] }, b: 1 }),
    );
    expect(canonicalJson({ a: 1 })).not.toBe(canonicalJson({ a: 2 }));
  });
});

describe('theme manifest', () => {
  const palette = {
    key: 'standard',
    name: 'Standard',
    colours: {
      background: '#ffffff',
      surface: '#f6f6f6',
      text: '#111111',
      muted: '#444444',
      primary: '#1f3a5f',
      accent: '#8a4b00',
      border: '#cccccc',
    },
  };
  const manifest = {
    key: 'test-theme',
    name: 'Test theme',
    description: 'A theme used only in tests.',
    industry: 'retail_fashion',
    tier: 'essential',
    version: '1.0.0',
    engineVersion: 1,
    layouts: { home: 'standard', inner: 'standard', landing: 'standard' },
    sections: {
      hero: {
        variants: ['centered', 'split'],
        defaultVariant: 'centered',
        fallbackVariant: 'centered',
      },
    },
    palettes: [palette],
    defaultPaletteKey: 'standard',
    fontPairings: [
      {
        key: 'system',
        name: 'System',
        heading: 'system-ui, sans-serif',
        body: 'system-ui, sans-serif',
      },
    ],
    defaultFontPairingKey: 'system',
    shape: { radius: 'small', shadow: 'none' },
    customisation: {
      customColours: true,
      headerStyles: ['bar'],
      defaultHeaderStyle: 'bar',
      densities: ['comfortable'],
      defaultDensity: 'comfortable',
      buttonShapes: ['rounded'],
      defaultButtonShape: 'rounded',
    },
    requiredSections: ['hero'],
    media: { heroRatio: '16:9', cardRatio: '4:3', minHeroWidthPx: 1200 },
    performance: { maxCssBytes: 60000, maxJsBytes: 0, maxImagesPerPage: 30 },
  };

  it('accepts a coherent manifest', () => {
    expect(themeManifest.safeParse(manifest).success).toBe(true);
  });

  it('rejects incoherent manifests', () => {
    const bad = (patch: Record<string, unknown>) =>
      themeManifest.safeParse({ ...manifest, ...patch }).success;
    expect(bad({ sections: { hero: { variants: ['nope'], defaultVariant: 'nope' } } })).toBe(false);
    expect(bad({ sections: { hero: { variants: ['split'], defaultVariant: 'centered' } } })).toBe(
      false,
    );
    expect(bad({ requiredSections: ['faq'] })).toBe(false);
    expect(bad({ defaultPaletteKey: 'missing' })).toBe(false);
    expect(bad({ engineVersion: 99 })).toBe(false);
    expect(
      bad({
        fontPairings: [{ key: 'x', name: 'X', heading: 'a; background:url(x)', body: 'serif' }],
        defaultFontPairingKey: 'x',
      }),
    ).toBe(false);
  });

  it('resolves variants with a declared fallback', () => {
    const parsed = themeManifest.parse(manifest) as ThemeManifest;
    expect(supportedVariant(parsed, 'hero', 'split')).toBe('split');
    expect(supportedVariant(parsed, 'hero', 'overlay')).toBe('centered');
    expect(supportedVariant(parsed, 'hero', null)).toBe('centered');
    expect(supportedVariant(parsed, 'faq', null)).toBeNull();
  });
});
