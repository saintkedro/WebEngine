import { z } from 'zod';
import {
  catalogueSource,
  cta,
  hoursRow,
  httpsUrl,
  imageRef,
  items,
  optionalText,
  richBlock,
  slugSchema,
  SOCIAL_PLATFORMS,
  text,
} from './common.ts';
import type { EnquiryType } from './enquiry.ts';

// The shared section vocabulary (docs/07 section 3). A section type is the unit
// that connects content to themes: content validates against the schema here, and
// every theme renders the same schema in its own way.

export const SECTION_GROUPS = [
  'core',
  'catalogue',
  'retail',
  'food',
  'real_estate',
  'professional',
  'education',
  'hospitality',
  'landing',
] as const;
export type SectionGroup = (typeof SECTION_GROUPS)[number];

/** The industry whose blueprint a group belongs to. Core, catalogue and landing serve all. */
export const GROUP_INDUSTRY: Partial<Record<SectionGroup, string>> = {
  retail: 'retail_fashion',
  food: 'restaurants_food',
  real_estate: 'real_estate',
  professional: 'professional_services',
  education: 'schools_education',
  hospitality: 'hotels_hospitality',
};

export interface SectionDefinition<
  V extends readonly string[] = readonly string[],
  S extends z.ZodType = z.ZodType,
> {
  group: SectionGroup;
  label: string;
  /** Variants in the shared vocabulary. A theme supports a subset. */
  variants: V;
  defaultVariant: V[number];
  schema: S;
  /** Set for sections that render an enquiry form. */
  enquiry?: EnquiryType;
}

function section<const V extends readonly [string, ...string[]], S extends z.ZodType>(
  group: SectionGroup,
  label: string,
  variants: V,
  schema: S,
  extra: { enquiry?: EnquiryType } = {},
): SectionDefinition<V, S> {
  return { group, label, variants, defaultVariant: variants[0], schema, ...extra };
}

// Reusable shapes -------------------------------------------------------------

const heading = { heading: optionalText(120), intro: optionalText(400) };
const showPrices = z.boolean().default(true);
const cardItem = z.object({ title: text(100), body: optionalText(400) });
const cardItemWithCta = cardItem.extend({ cta: cta.optional() });
const person = z.object({
  name: text(100),
  role: optionalText(100),
  bio: optionalText(600),
  image: imageRef.optional(),
});
const galleryImage = z.object({ image: imageRef, caption: optionalText(160) });
const form = z.object({
  heading: optionalText(120),
  intro: optionalText(400),
  submitLabel: text(40).default('Send enquiry'),
  consentText: optionalText(300),
});
const catalogueList = z.object({
  ...heading,
  source: catalogueSource.default({ kind: 'all' }),
  limit: z.number().int().min(1).max(48).default(12),
  showPrices,
});

// Definitions -----------------------------------------------------------------

export const SECTIONS = {
  // Core
  hero: section(
    'core',
    'Hero',
    ['centered', 'split', 'overlay'],
    z.object({
      eyebrow: optionalText(60),
      headline: text(120),
      subheadline: optionalText(300),
      image: imageRef.optional(),
      primaryCta: cta.optional(),
      secondaryCta: cta.optional(),
    }),
  ),
  rich_text: section(
    'core',
    'Text',
    ['default', 'narrow'],
    z.object({ heading: optionalText(120), blocks: items(richBlock, 1, 40) }),
  ),
  image_text: section(
    'core',
    'Image and text',
    ['image_left', 'image_right'],
    z.object({
      heading: text(120),
      body: text(1500),
      image: imageRef.optional(),
      cta: cta.optional(),
    }),
  ),
  feature_list: section(
    'core',
    'Feature list',
    ['grid', 'list'],
    z.object({ ...heading, items: items(cardItem, 1, 12) }),
  ),
  gallery: section(
    'core',
    'Gallery',
    ['grid', 'mosaic'],
    z.object({ heading: optionalText(120), images: items(galleryImage, 1, 24) }),
  ),
  testimonials: section(
    'core',
    'Testimonials',
    ['cards', 'single'],
    z.object({
      heading: optionalText(120),
      items: items(
        z.object({ quote: text(500), author: text(80), detail: optionalText(80) }),
        1,
        12,
      ),
    }),
  ),
  faq: section(
    'core',
    'Questions and answers',
    ['default'],
    z.object({
      heading: optionalText(120),
      items: items(z.object({ question: text(200), answer: text(1200) }), 1, 20),
    }),
  ),
  cta_banner: section(
    'core',
    'Call to action banner',
    ['default', 'inverted'],
    z.object({ headline: text(120), body: optionalText(300), cta, secondaryCta: cta.optional() }),
  ),
  contact_block: section(
    'core',
    'Contact details',
    ['default', 'split'],
    z.object({
      heading: optionalText(120),
      intro: optionalText(300),
      showPhone: z.boolean().default(true),
      showEmail: z.boolean().default(true),
      showWhatsapp: z.boolean().default(true),
      showAddress: z.boolean().default(true),
    }),
  ),
  contact_form: section(
    'core',
    'Contact form',
    ['default'],
    form.extend({ purpose: z.enum(['contact', 'product', 'admission']).default('contact') }),
  ),
  map_hours: section(
    'core',
    'Opening hours and map link',
    ['default'],
    z.object({
      heading: optionalText(120),
      hours: z.array(hoursRow).max(7).default([]),
      note: optionalText(300),
      mapUrl: httpsUrl.optional(),
    }),
  ),
  social_links: section(
    'core',
    'Social links',
    ['default'],
    z.object({
      heading: optionalText(120),
      links: items(z.object({ platform: z.enum(SOCIAL_PLATFORMS), url: httpsUrl }), 1, 8),
    }),
  ),

  // Catalogue (items come from the catalogue, not from the section)
  item_grid: section('catalogue', 'Item grid', ['cards', 'compact'], catalogueList),
  item_list: section('catalogue', 'Item list', ['list'], catalogueList),
  featured_items: section(
    'catalogue',
    'Featured items',
    ['cards', 'spotlight'],
    z.object({ ...heading, limit: z.number().int().min(1).max(12).default(4), showPrices }),
  ),
  category_tabs: section(
    'catalogue',
    'Items by category',
    ['default'],
    z.object({
      ...heading,
      showPrices,
      itemsPerCategory: z.number().int().min(1).max(24).default(8),
    }),
  ),
  price_list: section('catalogue', 'Price list', ['default'], catalogueList),

  // Retail and Fashion
  collection_showcase: section(
    'retail',
    'Collections',
    ['grid', 'feature'],
    z.object({
      ...heading,
      collections: items(
        z.object({
          title: text(80),
          description: optionalText(300),
          image: imageRef.optional(),
          cta: cta.optional(),
        }),
        1,
        8,
      ),
    }),
  ),
  lookbook: section(
    'retail',
    'Lookbook',
    ['default', 'staggered'],
    z.object({ ...heading, looks: items(galleryImage, 1, 16) }),
  ),
  whatsapp_order_cta: section(
    'retail',
    'Order on WhatsApp',
    ['default', 'banner'],
    z.object({
      headline: text(120),
      body: optionalText(300),
      buttonLabel: text(40).default('Order on WhatsApp'),
      messageTemplate: optionalText(300),
    }),
  ),

  // Restaurants and Food
  menu: section(
    'food',
    'Menu',
    ['default', 'columns'],
    z.object({
      ...heading,
      categoryKeys: z.array(z.string().max(64)).max(24).optional(),
      showPrices,
      note: optionalText(300),
    }),
  ),
  specials: section(
    'food',
    'Specials',
    ['cards', 'list'],
    z.object({
      ...heading,
      items: items(
        z.object({
          title: text(100),
          description: optionalText(300),
          priceText: optionalText(40),
          availableText: optionalText(80),
        }),
        1,
        8,
      ),
    }),
  ),
  reservation_form: section('food', 'Reservation form', ['default'], form, {
    enquiry: 'reservation',
  }),
  food_gallery: section(
    'food',
    'Food gallery',
    ['grid', 'mosaic'],
    z.object({ heading: optionalText(120), images: items(galleryImage, 1, 24) }),
  ),

  // Real Estate
  property_grid: section('real_estate', 'Properties', ['cards', 'list'], catalogueList),
  property_detail: section(
    'real_estate',
    'Property detail',
    ['default'],
    z.object({ itemSlug: slugSchema.min(1), showEnquiry: z.boolean().default(true) }),
  ),
  agent_card: section(
    'real_estate',
    'Agents',
    ['cards', 'featured'],
    z.object({ ...heading, agents: items(person, 1, 6), showContact: z.boolean().default(true) }),
  ),
  property_enquiry_form: section('real_estate', 'Property enquiry form', ['default'], form, {
    enquiry: 'property',
  }),

  // Professional Services
  service_list: section(
    'professional',
    'Services',
    ['grid', 'list'],
    z.object({ ...heading, items: items(cardItemWithCta, 1, 12) }),
  ),
  team_profiles: section(
    'professional',
    'Team',
    ['cards', 'compact'],
    z.object({ ...heading, members: items(person, 1, 16) }),
  ),
  credentials: section(
    'professional',
    'Credentials',
    ['default'],
    z.object({
      ...heading,
      items: items(
        z.object({ title: text(120), issuer: optionalText(120), year: optionalText(12) }),
        1,
        16,
      ),
    }),
  ),
  portfolio: section(
    'professional',
    'Portfolio',
    ['grid', 'list'],
    z.object({
      ...heading,
      items: items(
        z.object({
          title: text(100),
          description: optionalText(400),
          image: imageRef.optional(),
          outcome: optionalText(200),
        }),
        1,
        12,
      ),
    }),
  ),
  consultation_form: section('professional', 'Consultation form', ['default'], form, {
    enquiry: 'consultation',
  }),

  // Schools and Education
  programmes: section(
    'education',
    'Programmes',
    ['cards', 'list'],
    z.object({
      ...heading,
      items: items(
        z.object({
          title: text(100),
          level: optionalText(60),
          summary: optionalText(400),
          duration: optionalText(60),
          cta: cta.optional(),
        }),
        1,
        12,
      ),
    }),
  ),
  admissions_steps: section(
    'education',
    'Admissions steps',
    ['default'],
    z.object({ ...heading, steps: items(cardItem, 1, 10), cta: cta.optional() }),
  ),
  facilities: section(
    'education',
    'Facilities',
    ['grid', 'list'],
    z.object({
      ...heading,
      items: items(
        z.object({ title: text(100), body: optionalText(400), image: imageRef.optional() }),
        1,
        12,
      ),
    }),
  ),
  staff_directory: section(
    'education',
    'Staff directory',
    ['cards', 'list'],
    z.object({ ...heading, members: items(person, 1, 40) }),
  ),
  application_cta: section(
    'education',
    'Apply now',
    ['default', 'inverted'],
    z.object({ headline: text(120), body: optionalText(300), deadlineText: optionalText(80), cta }),
  ),
  calendar_notices: section(
    'education',
    'Calendar and notices',
    ['list'],
    z.object({
      ...heading,
      items: items(
        z.object({ title: text(120), dateText: text(60), body: optionalText(400) }),
        1,
        12,
      ),
    }),
  ),

  // Hotels and Hospitality
  room_list: section(
    'hospitality',
    'Rooms',
    ['cards', 'list'],
    z.object({ ...heading, limit: z.number().int().min(1).max(24).default(12), showPrices }),
  ),
  amenities: section(
    'hospitality',
    'Amenities',
    ['grid', 'list'],
    z.object({ ...heading, items: items(cardItem, 1, 24) }),
  ),
  offers: section(
    'hospitality',
    'Offers',
    ['cards', 'banner'],
    z.object({
      ...heading,
      items: items(
        z.object({
          title: text(100),
          body: optionalText(400),
          validText: optionalText(80),
          cta: cta.optional(),
        }),
        1,
        8,
      ),
    }),
  ),
  booking_enquiry_form: section('hospitality', 'Booking enquiry form', ['default'], form, {
    enquiry: 'room_booking',
  }),

  // Landing pages
  landing_hero: section(
    'landing',
    'Landing hero',
    ['centered', 'split'],
    z.object({
      headline: text(120),
      subheadline: optionalText(300),
      image: imageRef.optional(),
      cta,
    }),
  ),
  offer_details: section(
    'landing',
    'Offer details',
    ['default'],
    z.object({
      heading: optionalText(120),
      body: text(1500),
      highlights: z.array(text(160)).max(8).default([]),
      validText: optionalText(80),
    }),
  ),
  benefits: section(
    'landing',
    'Benefits',
    ['grid', 'list'],
    z.object({ heading: optionalText(120), items: items(cardItem, 1, 8) }),
  ),
  landing_cta: section(
    'landing',
    'Landing call to action',
    ['default', 'inverted'],
    z.object({ headline: text(120), body: optionalText(300), cta }),
  ),
  landing_form: section('landing', 'Landing form', ['default'], form, { enquiry: 'contact' }),
} as const;

export type SectionType = keyof typeof SECTIONS;
export const SECTION_TYPES = Object.keys(SECTIONS) as SectionType[];

export type SectionContent<T extends SectionType> = z.output<(typeof SECTIONS)[T]['schema']>;
export type SectionVariant<T extends SectionType> = (typeof SECTIONS)[T]['variants'][number];

export function isSectionType(value: string): value is SectionType {
  return Object.hasOwn(SECTIONS, value);
}

export function sectionDefinition(type: SectionType): SectionDefinition {
  return SECTIONS[type];
}

export function isValidVariant(type: SectionType, variant: string): boolean {
  return (SECTIONS[type].variants as readonly string[]).includes(variant);
}

export type ParsedSection =
  { ok: true; content: unknown } | { ok: false; issues: { path: string; message: string }[] };

/** Validates untrusted stored content against its section schema. */
export function parseSectionContent(type: SectionType, content: unknown): ParsedSection {
  const result = SECTIONS[type].schema.safeParse(content);
  if (result.success) return { ok: true, content: result.data };
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })),
  };
}

/** Section types that can appear in a theme for an industry: core, catalogue, landing and its own group. */
export function sectionTypesForIndustry(industryKey: string): SectionType[] {
  return SECTION_TYPES.filter((type) => {
    const group = SECTIONS[type].group;
    const owner = GROUP_INDUSTRY[group];
    return owner === undefined || owner === industryKey;
  });
}
