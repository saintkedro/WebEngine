import type { ReactNode } from 'react';
import {
  hasText,
  type Cta,
  type ImageRef,
  type LinkTarget,
  type SectionType,
} from '@eds/content-model';
import type { RenderContext } from './types.ts';

// Building blocks shared by every section renderer.

export interface ResolvedLink {
  href: string;
  external: boolean;
}

const digits = (value: string | undefined) => (value ?? '').replace(/[^\d]/g, '');

/** Turns a structured link target into a safe href, or null when it cannot be resolved. */
export function resolveLink(target: LinkTarget, ctx: RenderContext): ResolvedLink | null {
  switch (target.kind) {
    case 'page': {
      const href = ctx.pageHref(target.slug);
      return href ? { href, external: false } : null;
    }
    case 'external': {
      try {
        const url = new URL(target.url);
        return url.protocol === 'https:' ? { href: url.toString(), external: true } : null;
      } catch {
        return null;
      }
    }
    case 'phone': {
      const number = ctx.business.phone?.replace(/[^\d+]/g, '');
      return number ? { href: `tel:${number}`, external: false } : null;
    }
    case 'whatsapp': {
      const number = digits(ctx.business.whatsapp);
      if (!number) return null;
      const text = hasText(target.message) ? `?text=${encodeURIComponent(target.message)}` : '';
      return { href: `https://wa.me/${number}${text}`, external: true };
    }
    case 'email': {
      const email = ctx.business.email;
      return email && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)
        ? { href: `mailto:${email}`, external: false }
        : null;
    }
    case 'form': {
      if (ctx.firstFormSectionId) return { href: '#enquiry', external: false };
      const contact = ctx.pageHref('contact');
      return contact ? { href: contact, external: false } : null;
    }
  }
}

export function CtaLink({
  cta,
  ctx,
  kind = 'primary',
}: {
  cta: Cta | undefined;
  ctx: RenderContext;
  kind?: 'primary' | 'secondary';
}): ReactNode {
  if (!cta) return null;
  const link = resolveLink(cta.target, ctx);
  if (!link) return null;
  return (
    <a
      className={`eds-btn eds-btn--${kind}`}
      href={link.href}
      {...(link.external ? { rel: 'noopener noreferrer' } : {})}
    >
      {cta.label}
    </a>
  );
}

/** A link built from a target, rendered as a plain link rather than a button. */
export function TextLink({
  target,
  ctx,
  children,
}: {
  target: LinkTarget;
  ctx: RenderContext;
  children: ReactNode;
}): ReactNode {
  const link = resolveLink(target, ctx);
  if (!link) return null;
  return (
    <a
      className="eds-link"
      href={link.href}
      {...(link.external ? { rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}

export function ImageSlot({
  image,
  ctx,
  className = '',
  eager = false,
  sizes,
}: {
  image: ImageRef | undefined;
  ctx: RenderContext;
  className?: string;
  eager?: boolean;
  sizes?: string;
}): ReactNode {
  if (!image) return null;
  const media = ctx.media(image);
  const alt = image.decorative ? '' : image.alt;
  if (media) {
    const focal = image.focal
      ? { objectPosition: `${image.focal.x * 100}% ${image.focal.y * 100}%` }
      : undefined;
    return (
      // Width and height come from the media record, so the browser reserves space.
      <img
        className={`eds-img ${className}`.trim()}
        src={media.src}
        width={media.width}
        height={media.height}
        {...(media.srcSet ? { srcSet: media.srcSet } : {})}
        sizes={sizes ?? media.sizes ?? '(min-width: 60rem) 50vw, 100vw'}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        style={focal}
      />
    );
  }
  // Placeholders appear only in previews, never on a published site.
  if (ctx.mode === 'live') return null;
  return (
    <div
      className={`eds-img eds-img--placeholder ${className}`.trim()}
      role="img"
      aria-label={alt || 'Image placeholder'}
    />
  );
}

export function SectionFrame({
  id,
  type,
  variant,
  heading,
  intro,
  isH1 = false,
  children,
}: {
  id: string;
  type: SectionType;
  variant: string;
  heading?: string | undefined;
  intro?: string | undefined;
  isH1?: boolean;
  children?: ReactNode;
}): ReactNode {
  const headingId = hasText(heading) ? `h-${id}` : undefined;
  const Heading = isH1 ? 'h1' : 'h2';
  return (
    <section
      id={`s-${id}`}
      className={`eds-section eds-s-${type} eds-v-${variant}`}
      {...(headingId ? { 'aria-labelledby': headingId } : {})}
    >
      <div className="eds-container">
        {hasText(heading) || hasText(intro) ? (
          <header className="eds-head">
            {hasText(heading) ? <Heading id={headingId}>{heading}</Heading> : null}
            {hasText(intro) ? <p className="eds-intro">{intro}</p> : null}
          </header>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export interface CardData {
  key: string;
  title: string;
  body?: string | undefined;
  meta?: (string | undefined)[];
  image?: ImageRef | undefined;
  cta?: Cta | undefined;
  price?: string | undefined;
  badge?: string | undefined;
  href?: string | undefined;
}

export function CardGrid({
  items,
  layout,
  ctx,
  numbered = false,
}: {
  items: CardData[];
  layout: 'grid' | 'list' | 'tiles';
  ctx: RenderContext;
  numbered?: boolean;
}): ReactNode {
  return (
    <ul className={`eds-cards eds-cards--${layout}`}>
      {items.map((item, index) => {
        const chips = (item.meta ?? []).filter(hasText);
        const hasFooter = hasText(item.price) || Boolean(item.cta);
        return (
          <li key={item.key} className="eds-card">
            {item.image ? (
              <div className="eds-card__media">
                <ImageSlot image={item.image} ctx={ctx} sizes="(min-width: 60rem) 33vw, 100vw" />
              </div>
            ) : null}
            <div className="eds-card__body">
              {item.badge ? <p className="eds-badge">{item.badge}</p> : null}
              <h3 className="eds-card__title">
                {numbered ? (
                  <span className="eds-card__number" aria-hidden="true">
                    {index + 1}
                  </span>
                ) : null}
                <span>{item.title}</span>
              </h3>
              {hasText(item.body) ? <p className="eds-card__text">{item.body}</p> : null}
              {chips.length > 0 ? (
                <div className="eds-card__chips">
                  {chips.map((line) => (
                    <span key={line} className="eds-chip">
                      {line}
                    </span>
                  ))}
                </div>
              ) : null}
              {hasFooter ? (
                <div className="eds-card__footer">
                  {hasText(item.price) ? <p className="eds-price">{item.price}</p> : null}
                  <CtaLink cta={item.cta} ctx={ctx} kind="secondary" />
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function sentenceCase(value: string): string {
  const spaced = value.replace(/[_-]+/g, ' ').trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
