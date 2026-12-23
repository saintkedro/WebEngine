import type { CSSProperties, ReactNode } from 'react';
import { hasText, readBrandSettings, type Cta } from '@eds/content-model';
import { CtaLink, TextLink } from './primitives.tsx';
import type { RenderContext, ShellProps } from './types.ts';

// The built-in layout shell, "standard". Themes restyle it with CSS (header style,
// density and button shape are display settings) or provide their own shell.

const INDUSTRY_PRIMARY_CTA: Record<string, string> = {
  hotels_hospitality: 'Book your stay',
  restaurants_food: 'Reserve a table',
  retail_fashion: 'Order on WhatsApp',
  real_estate: 'Book a viewing',
  professional_services: 'Book consultation',
  schools_education: 'Admissions enquiry',
};

function primaryConversionCta(ctx: RenderContext): Cta {
  const industry = ctx.manifest.industry;
  if (industry === 'retail_fashion' && ctx.business.whatsapp) {
    return {
      label: 'Order on WhatsApp',
      target: { kind: 'whatsapp', message: 'Hello, I would like to ask about an item' },
    };
  }
  const label = INDUSTRY_PRIMARY_CTA[industry] ?? 'Get in touch';
  return { label, target: { kind: 'form' } };
}

export function StandardShell({ ctx, resolved, themeKey, css, children }: ShellProps): ReactNode {
  const { business, page, site } = ctx;
  const brand = readBrandSettings(site.brand);
  const logo = brand.logo ? ctx.media(brand.logo) : null;
  const landing = page.kind === 'landing';
  const nav = site.pages.filter((p) => p.navVisible && p.kind === 'standard');
  const homeHref = ctx.pageHref('') ?? '#';
  const conversionCta = primaryConversionCta(ctx);

  return (
    <div
      className="eds-root"
      data-eds-theme={themeKey}
      data-header={resolved.headerStyle}
      data-density={resolved.density}
      data-buttons={resolved.buttonShape}
      data-landing={landing ? 'true' : undefined}
      style={resolved.vars as CSSProperties}
    >
      <style href={`eds-${themeKey}-${ctx.manifest.version}`} precedence="eds-theme">
        {css}
      </style>
      <a className="eds-skip" href="#main">
        Skip to main content
      </a>
      <header className="eds-header">
        <div className="eds-container eds-header__inner">
          <a className="eds-brand" href={homeHref}>
            {logo ? (
              <img
                className="eds-brand__logo"
                src={logo.src}
                width={logo.width}
                height={logo.height}
                alt={business.name}
              />
            ) : (
              <span className="eds-brand__name">{business.name}</span>
            )}
          </a>
          {!landing && nav.length > 0 ? (
            <nav className="eds-nav" aria-label="Main">
              <ul>
                {nav.map((item) => {
                  const href = ctx.pageHref(item.slug);
                  if (!href) return null;
                  return (
                    <li key={item.id}>
                      <a
                        href={href}
                        {...(item.id === page.id ? { 'aria-current': 'page' as const } : {})}
                      >
                        {item.title}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : null}
          <div className="eds-header__actions">
            <CtaLink cta={conversionCta} ctx={ctx} kind="primary" />
          </div>
        </div>
      </header>
      <main id="main" className="eds-main">
        {children}
      </main>
      <footer className="eds-footer">
        <div className="eds-container eds-footer__inner">
          <div className="eds-footer__about">
            <p className="eds-footer__name">{business.name}</p>
            {hasText(business.tagline) ? (
              <p className="eds-footer__tagline">{business.tagline}</p>
            ) : null}
            {business.address ? <p className="eds-footer__address">{business.address}</p> : null}
          </div>
          {!landing && nav.length > 0 ? (
            <nav className="eds-footer__nav" aria-label="Footer">
              <p className="eds-footer__heading">Explore</p>
              <ul>
                {nav.map((item) => {
                  const href = ctx.pageHref(item.slug);
                  if (!href) return null;
                  return (
                    <li key={item.id}>
                      <a href={href}>{item.title}</a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : null}
          <div className="eds-footer__contact">
            <p className="eds-footer__heading">Direct contact</p>
            {business.phone ? (
              <p>
                <TextLink target={{ kind: 'phone' }} ctx={ctx}>
                  {business.phone}
                </TextLink>
              </p>
            ) : null}
            {business.whatsapp ? (
              <p>
                <TextLink target={{ kind: 'whatsapp' }} ctx={ctx}>
                  WhatsApp {business.whatsapp}
                </TextLink>
              </p>
            ) : null}
            {business.email ? (
              <p>
                <TextLink target={{ kind: 'email' }} ctx={ctx}>
                  {business.email}
                </TextLink>
              </p>
            ) : null}
            <div className="eds-footer__cta">
              <CtaLink cta={conversionCta} ctx={ctx} kind="secondary" />
            </div>
          </div>
        </div>
        <div className="eds-container eds-footer__legal">
          <p>© {business.name}</p>
        </div>
      </footer>
    </div>
  );
}
