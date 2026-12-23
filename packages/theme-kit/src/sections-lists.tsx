import type { ReactNode } from 'react';
import { hasText, type ImageRef } from '@eds/content-model';
import { CardGrid, CtaLink, ImageSlot, SectionFrame, TextLink } from './primitives.tsx';
import type { RenderContext, SectionProps } from './types.ts';

// Sections that present a short list of cards, people or steps.

const layoutOf = (variant: string): 'grid' | 'list' => (variant === 'list' ? 'list' : 'grid');

export const FeatureList = ({ id, type, variant, content, ctx }: SectionProps<'feature_list'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout={layoutOf(variant)}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.body,
      }))}
    />
  </SectionFrame>
);

export const Benefits = ({ id, type, variant, content, ctx }: SectionProps<'benefits'>) => (
  <SectionFrame id={id} type={type} variant={variant} heading={content.heading}>
    <CardGrid
      ctx={ctx}
      layout={layoutOf(variant)}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.body,
      }))}
    />
  </SectionFrame>
);

export const Amenities = ({ id, type, variant, content, ctx }: SectionProps<'amenities'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout={variant === 'list' ? 'list' : 'tiles'}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.body,
      }))}
    />
  </SectionFrame>
);

export const ServiceList = ({ id, type, variant, content, ctx }: SectionProps<'service_list'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout={layoutOf(variant)}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.body,
        cta: item.cta,
      }))}
    />
  </SectionFrame>
);

export const Programmes = ({ id, type, variant, content, ctx }: SectionProps<'programmes'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout={variant === 'list' ? 'list' : 'grid'}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        badge: item.level,
        body: item.summary,
        meta: [item.duration],
        cta: item.cta,
      }))}
    />
  </SectionFrame>
);

export const Facilities = ({ id, type, variant, content, ctx }: SectionProps<'facilities'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout={layoutOf(variant)}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.body,
        image: item.image,
      }))}
    />
  </SectionFrame>
);

export const Offers = ({ id, type, variant, content, ctx }: SectionProps<'offers'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout={variant === 'banner' ? 'list' : 'grid'}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.body,
        meta: [item.validText],
        cta: item.cta,
      }))}
    />
  </SectionFrame>
);

export const Specials = ({ id, type, variant, content, ctx }: SectionProps<'specials'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout={variant === 'list' ? 'list' : 'grid'}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.description,
        meta: [item.availableText],
        price: item.priceText,
      }))}
    />
  </SectionFrame>
);

export const Portfolio = ({ id, type, variant, content, ctx }: SectionProps<'portfolio'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout={layoutOf(variant)}
      items={content.items.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.description,
        image: item.image,
        meta: [item.outcome],
      }))}
    />
  </SectionFrame>
);

export const CollectionShowcase = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'collection_showcase'>) => (
  <SectionFrame
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
  >
    <CardGrid
      ctx={ctx}
      layout="grid"
      items={content.collections.map((item, i) => ({
        key: String(i),
        title: item.title,
        body: item.description,
        image: item.image,
        cta: item.cta,
      }))}
    />
  </SectionFrame>
);

export function AdmissionsSteps({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'admissions_steps'>): ReactNode {
  return (
    <SectionFrame
      id={id}
      type={type}
      variant={variant}
      heading={content.heading}
      intro={content.intro}
    >
      <ol className="eds-steps">
        {content.steps.map((step, i) => (
          <li key={i} className="eds-steps__item">
            <h3>{step.title}</h3>
            {hasText(step.body) ? <p>{step.body}</p> : null}
          </li>
        ))}
      </ol>
      <div className="eds-actions">
        <CtaLink cta={content.cta} ctx={ctx} />
      </div>
    </SectionFrame>
  );
}

export function CalendarNotices({
  id,
  type,
  variant,
  content,
}: SectionProps<'calendar_notices'>): ReactNode {
  return (
    <SectionFrame
      id={id}
      type={type}
      variant={variant}
      heading={content.heading}
      intro={content.intro}
    >
      <ul className="eds-notices">
        {content.items.map((item, i) => (
          <li key={i} className="eds-notices__item">
            <p className="eds-date">{item.dateText}</p>
            <h3>{item.title}</h3>
            {hasText(item.body) ? <p>{item.body}</p> : null}
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}

export function Credentials({
  id,
  type,
  variant,
  content,
}: SectionProps<'credentials'>): ReactNode {
  return (
    <SectionFrame
      id={id}
      type={type}
      variant={variant}
      heading={content.heading}
      intro={content.intro}
    >
      <ul className="eds-credentials">
        {content.items.map((item, i) => (
          <li key={i}>
            <strong>{item.title}</strong>
            {hasText(item.issuer) || hasText(item.year) ? (
              <span>{[item.issuer, item.year].filter(hasText).join(', ')}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}

interface Person {
  name: string;
  role?: string | undefined;
  bio?: string | undefined;
  image?: ImageRef | undefined;
}

function People({
  id,
  type,
  variant,
  heading,
  intro,
  people,
  ctx,
  showContact = false,
}: {
  id: string;
  type: SectionProps['type'];
  variant: string;
  heading?: string | undefined;
  intro?: string | undefined;
  people: Person[];
  ctx: RenderContext;
  showContact?: boolean;
}): ReactNode {
  return (
    <SectionFrame id={id} type={type} variant={variant} heading={heading} intro={intro}>
      <ul
        className={`eds-people eds-people--${variant === 'list' || variant === 'compact' ? 'compact' : 'cards'}`}
      >
        {people.map((person, i) => (
          <li key={i} className="eds-person">
            {person.image ? (
              <div className="eds-person__photo">
                <ImageSlot image={person.image} ctx={ctx} sizes="160px" />
              </div>
            ) : null}
            <div className="eds-person__text">
              <h3>{person.name}</h3>
              {hasText(person.role) ? <p className="eds-person__role">{person.role}</p> : null}
              {hasText(person.bio) ? <p>{person.bio}</p> : null}
              {showContact ? (
                <p className="eds-person__contact">
                  <TextLink target={{ kind: 'phone' }} ctx={ctx}>
                    Call
                  </TextLink>
                  <TextLink target={{ kind: 'whatsapp' }} ctx={ctx}>
                    WhatsApp
                  </TextLink>
                  <TextLink target={{ kind: 'email' }} ctx={ctx}>
                    Email
                  </TextLink>
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}

export const TeamProfiles = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'team_profiles'>) => (
  <People
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
    people={content.members}
    ctx={ctx}
  />
);
export const StaffDirectory = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'staff_directory'>) => (
  <People
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
    people={content.members}
    ctx={ctx}
  />
);
export const AgentCard = ({ id, type, variant, content, ctx }: SectionProps<'agent_card'>) => (
  <People
    id={id}
    type={type}
    variant={variant}
    heading={content.heading}
    intro={content.intro}
    people={content.agents}
    ctx={ctx}
    showContact={content.showContact}
  />
);
