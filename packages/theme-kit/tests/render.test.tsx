import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { sampleSite, type RenderableSite } from '@eds/content-model';
import { SiteView } from '../src/index.ts';
import { fixtureTheme } from './fixture-theme.ts';

/** Markup without the stylesheet, so class names in CSS do not confuse assertions. */
const markup = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, '');
const pageHref = (slug: string) => (slug === '' ? '/' : `/${slug}`);

function render(site: RenderableSite, slug = '', mode: 'sample' | 'preview' | 'live' = 'sample') {
  return renderToStaticMarkup(<SiteView site={site} theme={fixtureTheme} pageSlug={slug} mode={mode} pageHref={pageHref} />);
}

describe('SiteView', () => {
  const site = sampleSite('retail_fashion');

  it('renders every page of a sample site with exactly one h1 and no scripts', () => {
    for (const page of site.pages) {
      const html = render(site, page.slug);
      expect(html.match(/<h1[\s>]/g)?.length, `h1 on ${page.slug || 'home'}`).toBe(1);
      expect(html).not.toMatch(/<script/i);
      expect(html).toContain('<main id="main"');
      expect(html).toContain('Skip to main content');
    }
  });

  it('returns nothing for a page that does not exist', () => {
    expect(render(site, 'missing')).toBe('');
  });

  it('writes theme CSS into the page without escaping selectors', () => {
    const html = render(site);
    expect(html).toContain('.eds-card > .eds-card__body');
    expect(html).toContain('<style');
  });

  it('applies design tokens as CSS variables on the root', () => {
    const html = render({ ...site, brand: { paletteKey: 'night' } });
    expect(html).toContain('--eds-bg:#101820');
    expect(html).toContain('--eds-on-primary:#111111');
  });

  it('uses a custom colour only when it is readable', () => {
    const readable = render({ ...site, brand: { customColours: { primary: '#123456' } } });
    expect(readable).toContain('--eds-primary:#123456');
    const faint = render({ ...site, brand: { customColours: { primary: '#ffee99' } } });
    expect(faint).not.toContain('#ffee99');
  });

  it('never lets a malicious setting reach a style attribute', () => {
    const html = render({
      ...site,
      brand: { paletteKey: 'x"><script>alert(1)</script>', customColours: { primary: 'red;background:url(//evil)' } },
      display: { headerStyle: 'bar"><img src=x onerror=alert(1)>' },
    });
    expect(html).not.toContain('evil');
    expect(html).not.toContain('onerror');
    expect(html).not.toMatch(/<script/i);
  });

  it('escapes content rather than trusting it', () => {
    const hostile: RenderableSite = {
      ...site,
      pages: site.pages.map((page) => ({
        ...page,
        sections: page.sections.map((s) =>
          s.type === 'hero'
            ? { ...s, content: { ...(s.content as object), headline: '<img src=x onerror=alert(1)>Hello' } }
            : s,
        ),
      })),
    };
    const html = render(hostile);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;Hello');
  });

  it('skips a section with invalid content and says so only in previews', () => {
    const broken: RenderableSite = {
      ...site,
      pages: site.pages.map((page) => ({
        ...page,
        sections: page.sections.map((s) => (s.type === 'hero' ? { ...s, content: { headline: 42 } } : s)),
      })),
    };
    expect(render(broken, '', 'preview')).toContain('its content is incomplete or invalid');
    const live = render(broken, '', 'live');
    expect(live).not.toContain('incomplete or invalid');
    expect(live).toContain('<h1>Home</h1>');
  });

  it('falls back to the theme default for a variant it does not support', () => {
    const withOverlay: RenderableSite = {
      ...site,
      pages: site.pages.map((page) => ({
        ...page,
        sections: page.sections.map((s) => (s.type === 'hero' ? { ...s, variant: 'overlay' } : s)),
      })),
    };
    const html = render(withOverlay);
    expect(markup(html)).toContain('eds-v-centered');
    expect(markup(html)).not.toContain('eds-v-overlay');
  });

  it('does not render a section the theme does not support', () => {
    const foreign: RenderableSite = {
      ...site,
      pages: site.pages.map((page) => ({
        ...page,
        sections: [
          ...page.sections,
          { id: 'x1', type: 'menu', variant: null, visible: true, content: { showPrices: true } },
        ],
      })),
    };
    expect(markup(render(foreign, '', 'live'))).not.toContain('eds-s-menu');
    expect(render(foreign, '', 'preview')).toContain('not supported by this theme');
  });

  it('hides sections the customer hid while switching themes', () => {
    const hero = site.pages[0]!.sections.find((s) => s.type === 'hero')!;
    const html = render({ ...site, display: { themeHiddenSectionIds: [hero.id] } }, '', 'live');
    expect(markup(html)).not.toContain('eds-s-hero');
  });

  it('shows enquiry forms switched off in previews and live only with an action', () => {
    const contact = render(site, 'contact', 'preview');
    expect(contact).toContain('<fieldset disabled=""');
    expect(contact).toContain('Preview only');
    const live = renderToStaticMarkup(
      <SiteView site={site} theme={fixtureTheme} pageSlug="contact" mode="live" pageHref={pageHref} enquiryAction="/enquiries" />,
    );
    expect(live).toContain('action="/enquiries"');
    expect(live).not.toContain('<fieldset disabled');
    expect(live).toContain('name="enquiry_type"');
  });

  it('resolves contact links from the business profile and never from content', () => {
    const html = render(site, 'contact');
    expect(html).toContain('href="tel:+2340000000000"');
    expect(html).toContain('href="mailto:hello@example.com"');
    expect(html).toContain('https://wa.me/2340000000000');
  });

  it('omits links it cannot resolve instead of rendering dead ones', () => {
    const noPhone: RenderableSite = { ...site, business: { name: 'No Contact Ltd' } };
    const html = render(noPhone, 'contact');
    expect(html).not.toContain('tel:');
    expect(html).not.toContain('wa.me');
    expect(html).not.toContain('mailto:');
  });

  it('shows placeholders in previews and nothing for missing images on a live site', () => {
    expect(markup(render(site, '', 'sample'))).toContain('eds-img--placeholder');
    expect(markup(render(site, '', 'live'))).not.toContain('eds-img--placeholder');
  });

  it('renders catalogue items with their price text', () => {
    const html = render(site, 'products');
    expect(html).toContain('Printed wrap dress');
    expect(html).toContain('[price]');
  });
});
