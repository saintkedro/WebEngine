import type { CSSProperties, ReactNode } from 'react';
import { hasText, readBrandSettings } from '@eds/content-model';
import { TextLink } from './primitives.tsx';
import type { ShellProps } from './types.ts';

// The built-in layout shell, "standard". Themes restyle it with CSS (header style,
// density and button shape are display settings) or provide their own shell.

export function StandardShell({ ctx, resolved, themeKey, css, children }: ShellProps): ReactNode {
  const { business, page, site } = ctx;
  const brand = readBrandSettings(site.brand);
  const logo = brand.logo ? ctx.media(brand.logo) : null;
  const landing = page.kind === 'landing';
  const nav = site.pages.filter((p) => p.navVisible && p.kind === 'standard');
  const homeHref = ctx.pageHref('') ?? '#';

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
      <a className="eds-skip" href="#main">Skip to main content</a>
      <header className="eds-header">
        <div className="eds-container eds-header__inner">
          <a className="eds-brand" href={homeHref}>
            {logo ? (
              <img className="eds-brand__logo" src={logo.src} width={logo.width} height={logo.height} alt={business.name} />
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
                      <a href={href} {...(item.id === page.id ? { 'aria-current': 'page' as const } : {})}>
                        {item.title}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : null}
        </div>
      </header>
      <main id="main" className="eds-main">
        {children}
      </main>
      <footer className="eds-footer">
        <div className="eds-container eds-footer__inner">
          <div className="eds-footer__about">
            <p className="eds-footer__name">{business.name}</p>
            {hasText(business.tagline) ? <p>{business.tagline}</p> : null}
          </div>
          <div className="eds-footer__contact">
            {business.phone ? <p><TextLink target={{ kind: 'phone' }} ctx={ctx}>{business.phone}</TextLink></p> : null}
            {business.email ? <p><TextLink target={{ kind: 'email' }} ctx={ctx}>{business.email}</TextLink></p> : null}
            {business.address ? <p>{business.address}</p> : null}
          </div>
        </div>
        <div className="eds-container eds-footer__legal">
          <p>© {business.name}</p>
        </div>
      </footer>
    </div>
  );
}
