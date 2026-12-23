import type { PageKind } from './site.ts';
import { GROUP_INDUSTRY, SECTIONS, type SectionType } from './sections.ts';

// Industry blueprints (docs/07 section 4). A blueprint defines the five standard
// pages, the landing page slot and the section order of each. It belongs to the
// content layer, not to a theme, so switching themes never changes page structure.
// These are starting proposals that pilot customers will refine.

export const INDUSTRY_KEYS = [
  'retail_fashion',
  'restaurants_food',
  'real_estate',
  'professional_services',
  'schools_education',
  'hotels_hospitality',
] as const;
export type IndustryKey = (typeof INDUSTRY_KEYS)[number];

export function isIndustryKey(value: string): value is IndustryKey {
  return (INDUSTRY_KEYS as readonly string[]).includes(value);
}

export interface BlueprintSection {
  type: SectionType;
  /** Required sections cannot be removed by the customer. */
  required: boolean;
}

export interface BlueprintPage {
  blueprintKey: string;
  kind: Extract<PageKind, 'standard' | 'landing'>;
  /** '' is the home page. */
  slug: string;
  title: string;
  navVisible: boolean;
  sections: BlueprintSection[];
}

export interface IndustryBlueprint {
  industryKey: IndustryKey;
  name: string;
  primaryConversion: string;
  pages: BlueprintPage[];
}

const req = (type: SectionType): BlueprintSection => ({ type, required: true });
const opt = (type: SectionType): BlueprintSection => ({ type, required: false });
const page = (
  blueprintKey: string,
  slug: string,
  title: string,
  sections: BlueprintSection[],
  kind: BlueprintPage['kind'] = 'standard',
): BlueprintPage => ({
  blueprintKey,
  kind,
  slug,
  title,
  navVisible: kind === 'standard',
  sections,
});

export const BLUEPRINTS: Record<IndustryKey, IndustryBlueprint> = {
  retail_fashion: {
    industryKey: 'retail_fashion',
    name: 'Retail and Fashion',
    primaryConversion: 'WhatsApp order or product enquiry',
    pages: [
      page('home', '', 'Home', [
        req('hero'),
        opt('collection_showcase'),
        opt('featured_items'),
        opt('image_text'),
        req('whatsapp_order_cta'),
      ]),
      page('about', 'about', 'About', [req('image_text'), opt('feature_list'), opt('cta_banner')]),
      page('products', 'products', 'Products', [req('category_tabs'), opt('cta_banner')]),
      page('lookbook', 'lookbook', 'Lookbook', [req('lookbook'), opt('gallery')]),
      page('contact', 'contact', 'Contact', [
        req('contact_block'),
        req('contact_form'),
        opt('map_hours'),
        opt('social_links'),
      ]),
      page(
        'landing',
        'offer',
        'Seasonal offer',
        [req('landing_hero'), req('offer_details'), opt('benefits'), req('whatsapp_order_cta')],
        'landing',
      ),
    ],
  },
  restaurants_food: {
    industryKey: 'restaurants_food',
    name: 'Restaurants and Food',
    primaryConversion: 'Reservation or order enquiry, call',
    pages: [
      page('home', '', 'Home', [
        req('hero'),
        opt('specials'),
        opt('image_text'),
        req('cta_banner'),
      ]),
      page('about', 'about', 'About', [req('image_text'), opt('feature_list')]),
      page('menu', 'menu', 'Menu', [req('menu'), opt('cta_banner')]),
      page('gallery', 'gallery', 'Gallery', [req('food_gallery')]),
      page('contact', 'contact', 'Contact and reservations', [
        req('contact_block'),
        req('reservation_form'),
        req('map_hours'),
        opt('social_links'),
      ]),
      page(
        'landing',
        'offer',
        'Special offer',
        [req('landing_hero'), req('offer_details'), opt('benefits'), req('landing_form')],
        'landing',
      ),
    ],
  },
  real_estate: {
    industryKey: 'real_estate',
    name: 'Real Estate',
    primaryConversion: 'Property enquiry',
    pages: [
      page('home', '', 'Home', [
        req('hero'),
        req('property_grid'),
        opt('feature_list'),
        req('cta_banner'),
      ]),
      page('about', 'about', 'About and agents', [req('image_text'), req('agent_card')]),
      page('properties', 'properties', 'Properties', [
        req('property_grid'),
        opt('property_enquiry_form'),
      ]),
      page('featured', 'featured', 'Featured', [req('featured_items'), opt('gallery')]),
      page('contact', 'contact', 'Contact', [
        req('contact_block'),
        req('property_enquiry_form'),
        opt('map_hours'),
        opt('social_links'),
      ]),
      page(
        'landing',
        'offer',
        'Featured development',
        [req('landing_hero'), req('offer_details'), opt('benefits'), req('landing_form')],
        'landing',
      ),
    ],
  },
  professional_services: {
    industryKey: 'professional_services',
    name: 'Professional Services',
    primaryConversion: 'Consultation request',
    pages: [
      page('home', '', 'Home', [
        req('hero'),
        req('service_list'),
        opt('image_text'),
        req('cta_banner'),
      ]),
      page('about', 'about', 'About and team', [req('image_text'), req('team_profiles')]),
      page('services', 'services', 'Services', [req('service_list'), opt('faq')]),
      page('portfolio', 'portfolio', 'Portfolio and credentials', [
        req('portfolio'),
        opt('credentials'),
      ]),
      page('contact', 'contact', 'Contact and consultation', [
        req('contact_block'),
        req('consultation_form'),
        opt('map_hours'),
      ]),
      page(
        'landing',
        'offer',
        'Consultation offer',
        [req('landing_hero'), req('offer_details'), opt('benefits'), req('landing_form')],
        'landing',
      ),
    ],
  },
  schools_education: {
    industryKey: 'schools_education',
    name: 'Schools and Education',
    primaryConversion: 'Admission enquiry or application',
    pages: [
      page('home', '', 'Home', [
        req('hero'),
        opt('feature_list'),
        req('programmes'),
        req('application_cta'),
      ]),
      page('about', 'about', 'About', [req('image_text'), opt('staff_directory')]),
      page('programmes', 'programmes', 'Programmes and admissions', [
        req('programmes'),
        req('admissions_steps'),
        opt('application_cta'),
      ]),
      page('facilities', 'facilities', 'Facilities and gallery', [
        req('facilities'),
        opt('gallery'),
      ]),
      page('contact', 'contact', 'Contact and apply', [
        req('contact_block'),
        req('contact_form'),
        opt('calendar_notices'),
        opt('map_hours'),
      ]),
      page(
        'landing',
        'admissions',
        'Admissions drive',
        [req('landing_hero'), req('offer_details'), opt('benefits'), req('landing_form')],
        'landing',
      ),
    ],
  },
  hotels_hospitality: {
    industryKey: 'hotels_hospitality',
    name: 'Hotels and Hospitality',
    primaryConversion: 'Booking enquiry',
    pages: [
      page('home', '', 'Home', [
        req('hero'),
        req('room_list'),
        opt('amenities'),
        opt('offers'),
        req('cta_banner'),
      ]),
      page('rooms', 'rooms', 'Rooms', [req('room_list'), opt('cta_banner')]),
      page('amenities', 'amenities', 'Amenities and gallery', [req('amenities'), opt('gallery')]),
      page('offers', 'offers', 'Offers and location', [req('offers'), req('map_hours')]),
      page('contact', 'contact', 'Contact and booking', [
        req('contact_block'),
        req('booking_enquiry_form'),
        opt('social_links'),
      ]),
      page(
        'landing',
        'offer',
        'Seasonal package',
        [req('landing_hero'), req('offer_details'), opt('benefits'), req('landing_form')],
        'landing',
      ),
    ],
  },
};

/** Every section type an industry's blueprint uses. */
export function blueprintSectionTypes(industryKey: IndustryKey): SectionType[] {
  const types = new Set<SectionType>();
  for (const p of BLUEPRINTS[industryKey].pages) for (const s of p.sections) types.add(s.type);
  return [...types];
}

/** Section types an industry blueprint must be able to render: the required ones. */
export function requiredSectionTypes(industryKey: IndustryKey): SectionType[] {
  const types = new Set<SectionType>();
  for (const p of BLUEPRINTS[industryKey].pages)
    for (const s of p.sections) if (s.required) types.add(s.type);
  return [...types];
}

/** A blueprint may only use core, catalogue, landing and its own industry's sections. */
export function blueprintUsesOnlyAllowedSections(industryKey: IndustryKey): boolean {
  return blueprintSectionTypes(industryKey).every((type) => {
    const owner = GROUP_INDUSTRY[SECTIONS[type].group];
    return owner === undefined || owner === industryKey;
  });
}
