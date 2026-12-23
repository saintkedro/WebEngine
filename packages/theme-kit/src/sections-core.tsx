import type { ReactNode } from 'react';
import { hasText, WEEKDAYS, type ImageRef, type Weekday } from '@eds/content-model';
import { CtaLink, ImageSlot, SectionFrame, TextLink, sentenceCase } from './primitives.tsx';
import type { RenderContext, SectionProps } from './types.ts';

// Core, banner and landing sections.

const DAY_NAMES: Record<Weekday, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

const SOCIAL_NAMES: Record<string, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  x: 'X',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  linkedin: 'LinkedIn',
  whatsapp: 'WhatsApp',
};

export function Hero({ id, variant, content, ctx, isH1 }: SectionProps<'hero'>): ReactNode {
  const Heading = isH1 ? 'h1' : 'h2';
  const hasImage = Boolean(content.image);
  return (
    <section
      id={`s-${id}`}
      className={`eds-section eds-s-hero eds-v-${variant}${hasImage ? '' : ' eds-no-image'}`}
    >
      {variant === 'overlay' && hasImage ? (
        <div className="eds-hero__backdrop">
          <ImageSlot image={content.image} ctx={ctx} eager sizes="100vw" />
        </div>
      ) : null}
      <div className="eds-container eds-hero__inner">
        <div className="eds-hero__text">
          {hasText(content.eyebrow) ? <p className="eds-eyebrow">{content.eyebrow}</p> : null}
          <Heading className="eds-hero__title">{content.headline}</Heading>
          {hasText(content.subheadline) ? (
            <p className="eds-hero__lead">{content.subheadline}</p>
          ) : null}
          <div className="eds-actions">
            <CtaLink cta={content.primaryCta} ctx={ctx} />
            <CtaLink cta={content.secondaryCta} ctx={ctx} kind="secondary" />
          </div>
        </div>
        {variant !== 'overlay' && hasImage ? (
          <div className="eds-hero__media">
            <ImageSlot
              image={content.image}
              ctx={ctx}
              eager
              sizes="(min-width: 60rem) 50vw, 100vw"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function RichText({ id, type, variant, content }: SectionProps<'rich_text'>): ReactNode {
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={content.heading}>
      <div className="eds-prose">
        {content.blocks.map((block, index) => {
          if (block.type === 'heading') return <h3 key={index}>{block.text}</h3>;
          if (block.type === 'list') {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List key={index}>
                {block.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </List>
            );
          }
          return <p key={index}>{block.text}</p>;
        })}
      </div>
    </SectionFrame>
  );
}

export function ImageText({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'image_text'>): ReactNode {
  return (
    <section
      id={`s-${id}`}
      className={`eds-section eds-s-${type} eds-v-${variant}`}
      aria-labelledby={`h-${id}`}
    >
      <div className="eds-container eds-split">
        <div className="eds-split__media">
          <ImageSlot image={content.image} ctx={ctx} />
        </div>
        <div className="eds-split__text">
          <h2 id={`h-${id}`}>{content.heading}</h2>
          <p>{content.body}</p>
          <CtaLink cta={content.cta} ctx={ctx} kind="secondary" />
        </div>
      </div>
    </section>
  );
}

export function Gallery({
  id,
  type,
  variant,
  heading,
  images,
  ctx,
}: {
  id: string;
  type: SectionProps['type'];
  variant: string;
  heading?: string | undefined;
  images: { image: ImageRef; caption?: string | undefined }[];
  ctx: RenderContext;
}): ReactNode {
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={heading}>
      <ul className="eds-gallery">
        {images.map((entry, index) => (
          <li key={index} className="eds-gallery__item">
            <figure>
              <ImageSlot image={entry.image} ctx={ctx} sizes="(min-width: 60rem) 33vw, 50vw" />
              {hasText(entry.caption) ? <figcaption>{entry.caption}</figcaption> : null}
            </figure>
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}

export const GalleryRenderer = ({ id, type, variant, content, ctx }: SectionProps<'gallery'>) => (
  <Gallery
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    images={content.images}
    ctx={ctx}
  />
);
export const FoodGallery = ({ id, type, variant, content, ctx }: SectionProps<'food_gallery'>) => (
  <Gallery
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    images={content.images}
    ctx={ctx}
  />
);
export const Lookbook = ({ id, type, variant, content, ctx }: SectionProps<'lookbook'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <ul className="eds-gallery">
      {content.looks.map((look, index) => (
        <li key={index} className="eds-gallery__item">
          <figure>
            <ImageSlot image={look.image} ctx={ctx} sizes="(min-width: 60rem) 33vw, 50vw" />
            {hasText(look.caption) ? <figcaption>{look.caption}</figcaption> : null}
          </figure>
        </li>
      ))}
    </ul>
  </SectionFrame>
);

export function Testimonials({
  id,
  type,
  variant,
  content,
}: SectionProps<'testimonials'>): ReactNode {
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={content.heading}>
      <ul className="eds-quotes">
        {content.items.map((item, index) => (
          <li key={index}>
            <figure className="eds-quote">
              <blockquote>
                <p>{item.quote}</p>
              </blockquote>
              <figcaption>
                <strong>{item.author}</strong>
                {hasText(item.detail) ? <span>{item.detail}</span> : null}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}

export function Faq({ id, type, variant, content }: SectionProps<'faq'>): ReactNode {
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={content.heading}>
      <div className="eds-faq">
        {content.items.map((item, index) => (
          <details key={index} className="eds-faq__item">
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </SectionFrame>
  );
}

function Banner({
  id,
  type,
  variant,
  headline,
  body,
  ctx,
  primary,
  secondary,
}: {
  id: string;
  type: SectionProps['type'];
  variant: string;
  headline: string;
  body?: string | undefined;
  ctx: RenderContext;
  primary?: Parameters<typeof CtaLink>[0]['cta'];
  secondary?: Parameters<typeof CtaLink>[0]['cta'];
}): ReactNode {
  return (
    <section
      id={`s-${id}`}
      className={`eds-section eds-s-${type} eds-v-${variant} eds-banner`}
      aria-labelledby={`h-${id}`}
    >
      <div className="eds-container eds-banner__inner">
        <div className="eds-banner__text">
          <h2 id={`h-${id}`}>{headline}</h2>
          {hasText(body) ? <p>{body}</p> : null}
        </div>
        <div className="eds-actions">
          <CtaLink cta={primary} ctx={ctx} />
          <CtaLink cta={secondary} ctx={ctx} kind="secondary" />
        </div>
      </div>
    </section>
  );
}

export const CtaBanner = ({ id, type, variant, content, ctx }: SectionProps<'cta_banner'>) => (
  <Banner
    id={id}
    type={type}
    variant={variant}
    headline={content.headline}
    body={content.body}
    ctx={ctx}
    primary={content.cta}
    secondary={content.secondaryCta}
  />
);
export const ApplicationCta = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'application_cta'>) => (
  <Banner
    id={id}
    type={type}
    variant={variant}
    headline={content.headline}
    body={[content.body, content.deadlineText].filter(hasText).join(' ') || undefined}
    ctx={ctx}
    primary={content.cta}
  />
);
export const LandingCta = ({ id, type, variant, content, ctx }: SectionProps<'landing_cta'>) => (
  <Banner
    id={id}
    type={type}
    variant={variant}
    headline={content.headline}
    body={content.body}
    ctx={ctx}
    primary={content.cta}
  />
);

export function WhatsappOrderCta({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'whatsapp_order_cta'>): ReactNode {
  const cta = {
    label: content.buttonLabel,
    target: { kind: 'whatsapp' as const, message: content.messageTemplate },
  };
  const hasWhatsapp = Boolean(ctx.business.whatsapp);
  return (
    <Banner
      id={id}
      type={type}
      variant={variant}
      headline={content.headline}
      body={content.body}
      ctx={ctx}
      primary={hasWhatsapp ? cta : { label: 'Contact us', target: { kind: 'form' as const } }}
    />
  );
}

export function ContactBlock({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'contact_block'>): ReactNode {
  const b = ctx.business;
  const rows: { label: string; node: ReactNode }[] = [];
  if (content.showPhone && b.phone) {
    rows.push({
      label: 'Phone',
      node: (
        <TextLink target={{ kind: 'phone' }} ctx={ctx}>
          {b.phone}
        </TextLink>
      ),
    });
  }
  if (content.showWhatsapp && b.whatsapp) {
    rows.push({
      label: 'WhatsApp',
      node: (
        <TextLink target={{ kind: 'whatsapp' }} ctx={ctx}>
          {b.whatsapp}
        </TextLink>
      ),
    });
  }
  if (content.showEmail && b.email) {
    rows.push({
      label: 'Email',
      node: (
        <TextLink target={{ kind: 'email' }} ctx={ctx}>
          {b.email}
        </TextLink>
      ),
    });
  }
  if (content.showAddress && b.address)
    rows.push({ label: 'Address', node: <address>{b.address}</address> });
  return (
    <SectionFrame
      id={id}
      type={type}
      variant={variant}
      heading={content.heading}
      intro={content.intro}
    >
      {rows.length > 0 ? (
        <dl className="eds-contact">
          {rows.map((row) => (
            <div key={row.label} className="eds-contact__row">
              <dt>{row.label}</dt>
              <dd>{row.node}</dd>
            </div>
          ))}
        </dl>
      ) : (
        ctx.mode !== 'live' && (
          <p className="eds-empty">Contact details from your business profile appear here.</p>
        )
      )}
    </SectionFrame>
  );
}

export function MapHours({ id, type, variant, content }: SectionProps<'map_hours'>): ReactNode {
  const ordered = [...content.hours].sort(
    (a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day),
  );
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={content.heading}>
      {ordered.length > 0 ? (
        <table className="eds-hours">
          <caption className="eds-sr-only">Opening hours</caption>
          <tbody>
            {ordered.map((row) => (
              <tr key={row.day}>
                <th scope="row">{DAY_NAMES[row.day]}</th>
                <td>{row.closed ? 'Closed' : `${row.opens} to ${row.closes}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {hasText(content.note) ? <p className="eds-note">{content.note}</p> : null}
      {content.mapUrl ? (
        <p>
          <a className="eds-link" href={content.mapUrl} rel="noopener noreferrer">
            View on a map
          </a>
        </p>
      ) : null}
    </SectionFrame>
  );
}

export function SocialLinks({
  id,
  type,
  variant,
  content,
}: SectionProps<'social_links'>): ReactNode {
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={content.heading}>
      <ul className="eds-social">
        {content.links.map((link) => (
          <li key={link.platform + link.url}>
            <a className="eds-link" href={link.url} rel="noopener noreferrer">
              {SOCIAL_NAMES[link.platform] ?? sentenceCase(link.platform)}
            </a>
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}

// Landing sections ---------------------------------------------------------------

export function LandingHero({
  id,
  variant,
  content,
  ctx,
}: SectionProps<'landing_hero'>): ReactNode {
  const hasImage = Boolean(content.image);
  return (
    <section
      id={`s-${id}`}
      className={`eds-section eds-s-landing_hero eds-v-${variant}${hasImage ? '' : ' eds-no-image'}`}
    >
      <div className="eds-container eds-hero__inner">
        <div className="eds-hero__text">
          <h1 className="eds-hero__title">{content.headline}</h1>
          {hasText(content.subheadline) ? (
            <p className="eds-hero__lead">{content.subheadline}</p>
          ) : null}
          <div className="eds-actions">
            <CtaLink cta={content.cta} ctx={ctx} />
          </div>
        </div>
        {hasImage ? (
          <div className="eds-hero__media">
            <ImageSlot image={content.image} ctx={ctx} eager />
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function OfferDetails({
  id,
  type,
  variant,
  content,
}: SectionProps<'offer_details'>): ReactNode {
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={content.heading}>
      <div className="eds-prose">
        <p>{content.body}</p>
        {content.highlights.length > 0 ? (
          <ul className="eds-checks">
            {content.highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        ) : null}
        {hasText(content.validText) ? <p className="eds-note">{content.validText}</p> : null}
      </div>
    </SectionFrame>
  );
}
