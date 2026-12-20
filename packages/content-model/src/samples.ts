import type { CatalogCategory, CatalogItem, CatalogItemType, Catalogue } from './catalogue.ts';
import type { Cta, HoursRow } from './common.ts';
import { BLUEPRINTS, type IndustryKey } from './blueprints.ts';
import type { SectionType } from './sections.ts';
import type { RenderableBusiness, RenderablePage, RenderableSite } from './site.ts';

// Sample content per industry. It serves two purposes: the theme catalogue previews
// and the starting text of a new draft site. Rules (docs/07 section 3, docs/18 Phase 2
// entry): realistic but generic, never an invented claim, statistic, award or
// testimonial, and every specific that a business must supply is a clear placeholder.
// Prices in the catalogue are the placeholder "[price]", never a number.

export const SAMPLE_MEDIA_ID = '00000000-0000-4000-8000-000000000000';

const image = (alt: string) => ({ mediaId: SAMPLE_MEDIA_ID, alt, decorative: false });
const guid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const page = (slug: string): Cta['target'] => ({ kind: 'page', slug });
const button = (label: string, target: Cta['target']): Cta => ({ label, target });

interface ItemSeed {
  category: string;
  type: CatalogItemType;
  name: string;
  summary: string;
  featured?: boolean;
  attributes?: Record<string, string | number | boolean>;
}

interface Kit {
  name: string;
  tagline: string;
  city: string;
  hero: { eyebrow: string; headline: string; sub: string; cta: Cta; secondary?: Cta };
  about: { heading: string; body: string };
  features: { title: string; body: string }[];
  categories: CatalogCategory[];
  items: ItemSeed[];
  banner: { headline: string; body: string; cta: Cta };
  landing: {
    headline: string;
    sub: string;
    body: string;
    highlights: string[];
    valid: string;
    cta: string;
    benefits: { title: string; body: string }[];
  };
  faq: { question: string; answer: string }[];
  hours: HoursRow[];
  lists: {
    collections?: { title: string; description: string }[];
    specials?: { title: string; description: string }[];
    people?: { name: string; role: string; bio: string }[];
    services?: { title: string; body: string }[];
    credentials?: { title: string; issuer: string }[];
    portfolio?: { title: string; description: string }[];
    programmes?: { title: string; level: string; summary: string }[];
    steps?: { title: string; body: string }[];
    facilities?: { title: string; body: string }[];
    notices?: { title: string; dateText: string; body: string }[];
    amenities?: { title: string; body: string }[];
    offers?: { title: string; body: string }[];
  };
}

const WEEK_HOURS: HoursRow[] = [
  ...(['mon', 'tue', 'wed', 'thu', 'fri'] as const).map((day) => ({
    day, closed: false, opens: '09:00', closes: '17:00',
  })),
  { day: 'sat', closed: false, opens: '10:00', closes: '14:00' },
  { day: 'sun', closed: true },
];

const LONG_HOURS: HoursRow[] = [
  ...(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const).map((day) => ({
    day, closed: false, opens: '11:00', closes: '21:00',
  })),
  { day: 'sun', closed: false, opens: '12:00', closes: '18:00' },
];

const KITS: Record<IndustryKey, Kit> = {
  retail_fashion: {
    name: 'Sample Boutique',
    tagline: 'Clothing, accessories and gifts',
    city: 'Lagos',
    hero: {
      eyebrow: 'New arrivals',
      headline: 'Clothing and accessories, chosen with care',
      sub: 'Replace this line with one sentence about what you sell and who it is for.',
      cta: button('Shop the collection', page('products')),
      secondary: button('See the lookbook', page('lookbook')),
    },
    about: {
      heading: 'Our story',
      body: 'Tell visitors how your shop began, what you stock and why customers choose you. Write in your own words, in the first person if you like, and keep it to a short paragraph or two.',
    },
    features: [
      { title: 'Order your way', body: 'Describe how customers can order: in the shop, by phone or on WhatsApp.' },
      { title: 'Delivery', body: 'Explain where you deliver and how long it usually takes.' },
      { title: 'Returns', body: 'State your returns or exchange policy in plain words.' },
    ],
    categories: [
      { key: 'womenswear', name: 'Womenswear' },
      { key: 'menswear', name: 'Menswear' },
      { key: 'accessories', name: 'Accessories' },
    ],
    items: [
      { category: 'womenswear', type: 'product', name: 'Printed wrap dress', summary: 'Add a short description, sizes and colours.', featured: true, attributes: { sizes: 'S to XL' } },
      { category: 'womenswear', type: 'product', name: 'Tailored two-piece set', summary: 'Add a short description, sizes and colours.', featured: true },
      { category: 'menswear', type: 'product', name: 'Short-sleeve shirt', summary: 'Add a short description, sizes and colours.', featured: true },
      { category: 'menswear', type: 'product', name: 'Linen trousers', summary: 'Add a short description, sizes and colours.' },
      { category: 'accessories', type: 'product', name: 'Leather belt', summary: 'Add a short description and materials.', featured: true },
      { category: 'accessories', type: 'product', name: 'Woven tote bag', summary: 'Add a short description and materials.' },
    ],
    banner: { headline: 'Ask about any item', body: 'Message us with the item name and your size.', cta: button('Contact us', page('contact')) },
    landing: {
      headline: 'Seasonal offer',
      sub: 'Describe your current offer in one sentence.',
      body: 'Explain what the offer includes, who it is for and how to claim it. Be specific about any conditions.',
      highlights: ['What is included', 'Who can claim it', 'How to claim it'],
      valid: 'Offer dates: add them here',
      cta: 'Order on WhatsApp',
      benefits: [
        { title: 'Benefit one', body: 'Say what the customer gets.' },
        { title: 'Benefit two', body: 'Say what the customer gets.' },
        { title: 'Benefit three', body: 'Say what the customer gets.' },
      ],
    },
    faq: [],
    hours: WEEK_HOURS,
    lists: {
      collections: [
        { title: 'Everyday wear', description: 'Introduce this collection in a sentence.' },
        { title: 'Occasion wear', description: 'Introduce this collection in a sentence.' },
        { title: 'Accessories', description: 'Introduce this collection in a sentence.' },
      ],
    },
  },

  restaurants_food: {
    name: 'Sample Kitchen',
    tagline: 'Restaurant and catering',
    city: 'Abuja',
    hero: {
      eyebrow: 'Open for lunch and dinner',
      headline: 'Good food, served with care',
      sub: 'Replace this line with a sentence about your cooking and your restaurant.',
      cta: button('Book a table', page('contact')),
      secondary: button('See the menu', page('menu')),
    },
    about: {
      heading: 'About our kitchen',
      body: 'Tell visitors about your food, where your ingredients come from and who cooks. Keep it honest and personal; a short paragraph or two is enough.',
    },
    features: [
      { title: 'Dine in', body: 'Describe your dining room or outdoor seating.' },
      { title: 'Takeaway and delivery', body: 'Explain how customers can order food to go.' },
      { title: 'Events and catering', body: 'Say whether you cater for events and how to ask.' },
    ],
    categories: [
      { key: 'starters', name: 'Starters' },
      { key: 'mains', name: 'Main dishes' },
      { key: 'drinks', name: 'Drinks' },
    ],
    items: [
      { category: 'starters', type: 'menu_item', name: 'Pepper soup', summary: 'Describe the dish and its main ingredients.', attributes: { spice: 'Hot' } },
      { category: 'starters', type: 'menu_item', name: 'Suya skewers', summary: 'Describe the dish and its main ingredients.' },
      { category: 'mains', type: 'menu_item', name: 'Jollof rice with chicken', summary: 'Describe the dish and its main ingredients.', featured: true },
      { category: 'mains', type: 'menu_item', name: 'Grilled fish with plantain', summary: 'Describe the dish and its main ingredients.', featured: true },
      { category: 'mains', type: 'menu_item', name: 'Vegetable stir-fry', summary: 'Describe the dish and its main ingredients.', attributes: { vegetarian: true } },
      { category: 'drinks', type: 'menu_item', name: 'Zobo', summary: 'Describe the drink.' },
      { category: 'drinks', type: 'menu_item', name: 'Fresh juice', summary: 'Describe the drink.' },
    ],
    banner: { headline: 'Reserve your table', body: 'Tell us the date, time and number of guests.', cta: button('Book a table', page('contact')) },
    landing: {
      headline: 'Special offer',
      sub: 'Describe your offer, event or catering package in one sentence.',
      body: 'Explain what is on offer, when it is available and how to book. Be specific about any limits.',
      highlights: ['What is included', 'When it is available', 'How to book'],
      valid: 'Dates: add them here',
      cta: 'Enquire now',
      benefits: [
        { title: 'Benefit one', body: 'Say what guests get.' },
        { title: 'Benefit two', body: 'Say what guests get.' },
        { title: 'Benefit three', body: 'Say what guests get.' },
      ],
    },
    faq: [],
    hours: LONG_HOURS,
    lists: {
      specials: [
        { title: 'Dish of the day', description: 'Describe today’s special and when it is served.' },
        { title: 'Weekend special', description: 'Describe the special and when it is served.' },
        { title: 'Chef’s suggestion', description: 'Describe the dish and what goes into it.' },
      ],
    },
  },

  real_estate: {
    name: 'Sample Properties',
    tagline: 'Property sales and lettings',
    city: 'Port Harcourt',
    hero: {
      eyebrow: 'Homes, land and commercial space',
      headline: 'Find the right property',
      sub: 'Replace this line with a sentence about the areas and property types you handle.',
      cta: button('View properties', page('properties')),
      secondary: button('Talk to an agent', page('contact')),
    },
    about: {
      heading: 'About our agency',
      body: 'Tell visitors who you are, which areas you cover and how you work with buyers, tenants and owners. Add your registration details where the law requires them.',
    },
    features: [
      { title: 'Buying', body: 'Explain how you help buyers, from viewing to completion.' },
      { title: 'Renting', body: 'Explain how you help tenants and landlords.' },
      { title: 'Management', body: 'Describe any property management you offer.' },
    ],
    categories: [
      { key: 'for-sale', name: 'For sale' },
      { key: 'to-let', name: 'To let' },
    ],
    items: [
      { category: 'for-sale', type: 'property', name: 'Four-bedroom detached house', summary: 'Add the location and a short description.', featured: true, attributes: { bedrooms: 4, bathrooms: 4, location: 'Add location' } },
      { category: 'for-sale', type: 'property', name: 'Residential plot', summary: 'Add the location, size and title type.', featured: true, attributes: { size: 'Add size', location: 'Add location' } },
      { category: 'to-let', type: 'property', name: 'Two-bedroom apartment', summary: 'Add the location and a short description.', featured: true, attributes: { bedrooms: 2, bathrooms: 2, location: 'Add location' } },
      { category: 'to-let', type: 'property', name: 'Office space', summary: 'Add the location and floor area.', attributes: { location: 'Add location' } },
    ],
    banner: { headline: 'Ask about a property', body: 'Tell us which property you are interested in and how to reach you.', cta: button('Send an enquiry', page('contact')) },
    landing: {
      headline: 'Featured development',
      sub: 'Describe the development or listing in one sentence.',
      body: 'Describe the property or development, the location and who it suits. Add only facts you can support.',
      highlights: ['Location', 'Property types', 'Payment or letting terms'],
      valid: 'Availability: add details here',
      cta: 'Enquire now',
      benefits: [
        { title: 'Feature one', body: 'Say what the buyer or tenant gets.' },
        { title: 'Feature two', body: 'Say what the buyer or tenant gets.' },
        { title: 'Feature three', body: 'Say what the buyer or tenant gets.' },
      ],
    },
    faq: [],
    hours: WEEK_HOURS,
    lists: {
      people: [
        { name: 'Agent name', role: 'Sales agent', bio: 'Add a short biography and the areas this agent covers.' },
        { name: 'Agent name', role: 'Lettings agent', bio: 'Add a short biography and the areas this agent covers.' },
      ],
    },
  },

  professional_services: {
    name: 'Sample Advisory',
    tagline: 'Professional advice for small businesses',
    city: 'Lagos',
    hero: {
      eyebrow: 'Professional services',
      headline: 'Clear advice for your business',
      sub: 'Replace this line with a sentence about the problems you solve and for whom.',
      cta: button('Book a consultation', page('contact')),
      secondary: button('Our services', page('services')),
    },
    about: {
      heading: 'About the practice',
      body: 'Tell visitors who you are, your background and how you work with clients. Only state qualifications and experience you can document.',
    },
    features: [
      { title: 'Initial consultation', body: 'Explain what happens in a first meeting.' },
      { title: 'Clear scope', body: 'Explain how you agree the work before it starts.' },
      { title: 'Regular updates', body: 'Explain how you keep clients informed.' },
    ],
    categories: [{ key: 'services', name: 'Services' }],
    items: [],
    banner: { headline: 'Talk to us about your needs', body: 'Request a consultation and tell us a little about your situation.', cta: button('Request a consultation', page('contact')) },
    landing: {
      headline: 'Consultation offer',
      sub: 'Describe your consultation offer in one sentence.',
      body: 'Explain what the consultation covers, how long it lasts and what the client should prepare.',
      highlights: ['What the session covers', 'How long it lasts', 'What to bring'],
      valid: 'Availability: add details here',
      cta: 'Request a consultation',
      benefits: [
        { title: 'Benefit one', body: 'Say what the client gets.' },
        { title: 'Benefit two', body: 'Say what the client gets.' },
        { title: 'Benefit three', body: 'Say what the client gets.' },
      ],
    },
    faq: [
      { question: 'How do I get started?', answer: 'Explain the first step, for example sending a consultation request or calling the office.' },
      { question: 'How do you charge?', answer: 'Explain how your fees work, or how you provide a quote.' },
      { question: 'How long does it take?', answer: 'Explain typical timelines and what they depend on.' },
    ],
    hours: WEEK_HOURS,
    lists: {
      services: [
        { title: 'Service one', body: 'Describe the service and who it is for.' },
        { title: 'Service two', body: 'Describe the service and who it is for.' },
        { title: 'Service three', body: 'Describe the service and who it is for.' },
      ],
      people: [
        { name: 'Team member name', role: 'Position', bio: 'Add a short biography and qualifications.' },
        { name: 'Team member name', role: 'Position', bio: 'Add a short biography and qualifications.' },
      ],
      credentials: [
        { title: 'Qualification or membership', issuer: 'Issuing body' },
        { title: 'Qualification or membership', issuer: 'Issuing body' },
      ],
      portfolio: [
        { title: 'Project name', description: 'Describe the work, with the client’s permission.' },
        { title: 'Project name', description: 'Describe the work, with the client’s permission.' },
      ],
    },
  },

  schools_education: {
    name: 'Sample School',
    tagline: 'Primary and secondary education',
    city: 'Ibadan',
    hero: {
      eyebrow: 'Admissions',
      headline: 'A place to learn and grow',
      sub: 'Replace this line with a sentence about your school and the pupils you teach.',
      cta: button('How to apply', page('programmes')),
      secondary: button('Contact the school', page('contact')),
    },
    about: {
      heading: 'About the school',
      body: 'Tell parents about your school’s history, ethos and approach. Include your registration or accreditation details where relevant.',
    },
    features: [
      { title: 'Curriculum', body: 'Describe the curriculum you follow.' },
      { title: 'Pastoral care', body: 'Describe how you look after pupils.' },
      { title: 'Activities', body: 'Describe clubs, sports and other activities.' },
    ],
    categories: [],
    items: [],
    banner: { headline: 'Apply for a place', body: 'Read the admissions steps, then send your enquiry.', cta: button('Apply now', page('contact')) },
    landing: {
      headline: 'Admissions are open',
      sub: 'Describe the intake and who can apply in one sentence.',
      body: 'Explain which classes have places, the term the admission is for and what parents need to do.',
      highlights: ['Classes with places', 'Entry requirements', 'Closing date'],
      valid: 'Closing date: add it here',
      cta: 'Enquire about admission',
      benefits: [
        { title: 'Benefit one', body: 'Say what pupils and parents get.' },
        { title: 'Benefit two', body: 'Say what pupils and parents get.' },
        { title: 'Benefit three', body: 'Say what pupils and parents get.' },
      ],
    },
    faq: [],
    hours: WEEK_HOURS,
    lists: {
      people: [
        { name: 'Head teacher name', role: 'Head teacher', bio: 'Add a short biography.' },
        { name: 'Teacher name', role: 'Teacher', bio: 'Add a short biography.' },
      ],
      programmes: [
        { title: 'Nursery', level: 'Ages to add', summary: 'Describe the programme in a sentence or two.' },
        { title: 'Primary', level: 'Classes to add', summary: 'Describe the programme in a sentence or two.' },
        { title: 'Secondary', level: 'Classes to add', summary: 'Describe the programme in a sentence or two.' },
      ],
      steps: [
        { title: 'Send an enquiry', body: 'Explain how parents make first contact.' },
        { title: 'Visit the school', body: 'Explain how parents can see the school.' },
        { title: 'Complete the application', body: 'Explain the documents and forms required.' },
        { title: 'Receive a decision', body: 'Explain when and how you reply.' },
      ],
      facilities: [
        { title: 'Classrooms', body: 'Describe the learning spaces.' },
        { title: 'Library', body: 'Describe the library and how it is used.' },
        { title: 'Sports field', body: 'Describe the sports facilities.' },
      ],
      notices: [
        { title: 'Term dates', dateText: 'Add the dates', body: 'Add the start and end dates of the term.' },
        { title: 'Open day', dateText: 'Add the date', body: 'Add what happens and how to attend.' },
      ],
    },
  },

  hotels_hospitality: {
    name: 'Sample Guesthouse',
    tagline: 'Rooms and hospitality',
    city: 'Calabar',
    hero: {
      eyebrow: 'Stay with us',
      headline: 'A comfortable place to stay',
      sub: 'Replace this line with a sentence about your property and the guests you welcome.',
      cta: button('See our rooms', page('rooms')),
      secondary: button('Make a booking enquiry', page('contact')),
    },
    about: {
      heading: 'About us',
      body: 'Tell guests about your property, its location and what a stay is like. Keep it factual and welcoming.',
    },
    features: [
      { title: 'Location', body: 'Describe where you are and what is nearby.' },
      { title: 'Service', body: 'Describe check-in, reception and guest services.' },
      { title: 'Food', body: 'Describe meals and any restaurant or bar.' },
    ],
    categories: [{ key: 'rooms', name: 'Rooms' }],
    items: [
      { category: 'rooms', type: 'room', name: 'Standard room', summary: 'Describe the room, bed type and who it suits.', featured: true, attributes: { sleeps: 2 } },
      { category: 'rooms', type: 'room', name: 'Deluxe room', summary: 'Describe the room, bed type and who it suits.', featured: true, attributes: { sleeps: 2 } },
      { category: 'rooms', type: 'room', name: 'Family suite', summary: 'Describe the suite and who it suits.', attributes: { sleeps: 4 } },
    ],
    banner: { headline: 'Plan your stay', body: 'Send your dates and number of guests and we will reply.', cta: button('Booking enquiry', page('contact')) },
    landing: {
      headline: 'Seasonal package',
      sub: 'Describe your package or event in one sentence.',
      body: 'Explain what the package includes, the dates it covers and how to book.',
      highlights: ['What is included', 'Dates', 'How to book'],
      valid: 'Dates: add them here',
      cta: 'Make a booking enquiry',
      benefits: [
        { title: 'Benefit one', body: 'Say what guests get.' },
        { title: 'Benefit two', body: 'Say what guests get.' },
        { title: 'Benefit three', body: 'Say what guests get.' },
      ],
    },
    faq: [],
    hours: LONG_HOURS,
    lists: {
      amenities: [
        { title: 'Wi-Fi', body: 'Describe coverage and any limits.' },
        { title: 'Parking', body: 'Describe the parking available.' },
        { title: 'Breakfast', body: 'Describe what is served and when.' },
        { title: 'Air conditioning', body: 'Say which rooms have it.' },
      ],
      offers: [
        { title: 'Weekend stay', body: 'Describe the offer and its conditions.' },
        { title: 'Group booking', body: 'Describe the offer and its conditions.' },
      ],
    },
  },
};

export const SAMPLE_BUSINESS_CONTACT = {
  phone: '+234 000 000 0000',
  whatsapp: '+234 000 000 0000',
  email: 'hello@example.com',
};

const FORM_CONSENT = 'We use the details you send only to reply to your enquiry.';

function list<T>(value: T[] | undefined, what: string): T[] {
  if (!value) throw new Error(`Sample kit is missing ${what}`);
  return value;
}

function sectionContent(type: SectionType, kit: Kit, industry: IndustryKey): unknown {
  const c = kit.lists;
  const form = { heading: 'Send us a message', intro: 'Fill in the form and we will get back to you.', submitLabel: 'Send enquiry', consentText: FORM_CONSENT };
  switch (type) {
    case 'hero':
      return {
        eyebrow: kit.hero.eyebrow,
        headline: kit.hero.headline,
        subheadline: kit.hero.sub,
        image: image('Placeholder for a photo that shows your business'),
        primaryCta: kit.hero.cta,
        secondaryCta: kit.hero.secondary,
      };
    case 'rich_text':
      return { heading: kit.about.heading, blocks: [{ type: 'paragraph', text: kit.about.body }] };
    case 'image_text':
      return { heading: kit.about.heading, body: kit.about.body, image: image('Placeholder for a photo of your business') };
    case 'feature_list':
      return { heading: 'What to expect', items: kit.features };
    case 'gallery':
    case 'food_gallery':
      return {
        heading: 'Gallery',
        images: Array.from({ length: 6 }, (_, i) => ({ image: image(`Placeholder photo ${i + 1}`), caption: 'Add a caption' })),
      };
    case 'testimonials':
      throw new Error('Sample content never includes testimonials');
    case 'faq':
      return { heading: 'Questions and answers', items: list(kit.faq, 'faq') };
    case 'cta_banner':
      return { headline: kit.banner.headline, body: kit.banner.body, cta: kit.banner.cta };
    case 'contact_block':
      return { heading: 'Get in touch', intro: 'Call, message or visit us.', showPhone: true, showEmail: true, showWhatsapp: true, showAddress: true };
    case 'contact_form':
      return { ...form, purpose: industry === 'schools_education' ? 'admission' : industry === 'retail_fashion' ? 'product' : 'contact' };
    case 'map_hours':
      return { heading: 'Opening hours', hours: kit.hours, note: 'Add directions or a landmark to help visitors find you.' };
    case 'social_links':
      return { heading: 'Follow us', links: [{ platform: 'instagram', url: 'https://www.instagram.com/' }, { platform: 'facebook', url: 'https://www.facebook.com/' }] };
    case 'item_grid':
      return { heading: 'Our range', source: { kind: 'all' }, limit: 12, showPrices: true };
    case 'item_list':
      return { heading: 'Our range', source: { kind: 'all' }, limit: 12, showPrices: true };
    case 'featured_items':
      return { heading: 'Featured', limit: 4, showPrices: true };
    case 'category_tabs':
      return { heading: 'Browse by category', showPrices: true, itemsPerCategory: 8 };
    case 'price_list':
      return { heading: 'Price list', source: { kind: 'all' }, limit: 24, showPrices: true };
    case 'collection_showcase':
      return {
        heading: 'Collections',
        collections: list(c.collections, 'collections').map((x) => ({ ...x, image: image(`Placeholder for ${x.title}`), cta: button('View', page('products')) })),
      };
    case 'lookbook':
      return { heading: 'Lookbook', looks: Array.from({ length: 6 }, (_, i) => ({ image: image(`Placeholder look ${i + 1}`), caption: 'Add a caption' })) };
    case 'whatsapp_order_cta':
      return { headline: 'Order on WhatsApp', body: 'Send us a message with what you would like and we will reply.', buttonLabel: 'Order on WhatsApp', messageTemplate: 'Hello, I would like to order' };
    case 'menu':
      return { heading: 'Our menu', showPrices: true, note: 'Add notes about ingredients or allergens here.' };
    case 'specials':
      return { heading: 'Specials', items: list(c.specials, 'specials').map((x) => ({ ...x, priceText: '[price]', availableText: 'Add days or times' })) };
    case 'reservation_form':
      return { ...form, heading: 'Reserve a table' };
    case 'property_grid':
      return { heading: 'Properties', source: { kind: 'all' }, limit: 12, showPrices: true };
    case 'property_detail':
      return { itemSlug: 'four-bedroom-detached-house', showEnquiry: true };
    case 'agent_card':
      return { heading: 'Our agents', agents: list(c.people, 'people').map((x) => ({ ...x, image: image('Placeholder for a portrait photo') })), showContact: true };
    case 'property_enquiry_form':
      return { ...form, heading: 'Enquire about a property' };
    case 'service_list':
      return { heading: 'What we do', items: list(c.services, 'services').map((x) => ({ ...x, cta: button('Ask about this', page('contact')) })) };
    case 'team_profiles':
      return { heading: 'Our team', members: list(c.people, 'people').map((x) => ({ ...x, image: image('Placeholder for a portrait photo') })) };
    case 'credentials':
      return { heading: 'Credentials', items: list(c.credentials, 'credentials').map((x) => ({ ...x, year: 'Year' })) };
    case 'portfolio':
      return { heading: 'Selected work', items: list(c.portfolio, 'portfolio').map((x) => ({ ...x, image: image('Placeholder for a project photo'), outcome: 'Describe the result' })) };
    case 'consultation_form':
      return { ...form, heading: 'Request a consultation' };
    case 'programmes':
      return { heading: 'Programmes', items: list(c.programmes, 'programmes').map((x) => ({ ...x, duration: 'Add duration', cta: button('How to apply', page('contact')) })) };
    case 'admissions_steps':
      return { heading: 'How admission works', steps: list(c.steps, 'steps'), cta: button('Start your enquiry', page('contact')) };
    case 'facilities':
      return { heading: 'Facilities', items: list(c.facilities, 'facilities').map((x) => ({ ...x, image: image('Placeholder for a facility photo') })) };
    case 'staff_directory':
      return { heading: 'Our staff', members: list(c.people, 'people').map((x) => ({ ...x, image: image('Placeholder for a portrait photo') })) };
    case 'application_cta':
      return { headline: kit.banner.headline, body: kit.banner.body, deadlineText: 'Add the closing date', cta: kit.banner.cta };
    case 'calendar_notices':
      return { heading: 'Calendar and notices', items: list(c.notices, 'notices') };
    case 'room_list':
      return { heading: 'Our rooms', limit: 12, showPrices: true };
    case 'amenities':
      return { heading: 'Amenities', items: list(c.amenities, 'amenities') };
    case 'offers':
      return { heading: 'Offers', items: list(c.offers, 'offers').map((x) => ({ ...x, validText: 'Add dates', cta: button('Enquire', page('contact')) })) };
    case 'booking_enquiry_form':
      return { ...form, heading: 'Booking enquiry' };
    case 'landing_hero':
      return { headline: kit.landing.headline, subheadline: kit.landing.sub, image: image('Placeholder for an offer photo'), cta: button(kit.landing.cta, { kind: 'form' }) };
    case 'offer_details':
      return { heading: 'What is on offer', body: kit.landing.body, highlights: kit.landing.highlights, validText: kit.landing.valid };
    case 'benefits':
      return { heading: 'Why choose this', items: kit.landing.benefits };
    case 'landing_cta':
      return { headline: kit.landing.headline, body: kit.landing.sub, cta: button(kit.landing.cta, { kind: 'form' }) };
    case 'landing_form':
      return { ...form, heading: kit.landing.cta };
    default: {
      const unhandled: never = type;
      throw new Error(`No sample content for section type ${String(unhandled)}`);
    }
  }
}

function buildCatalogue(industry: IndustryKey): Catalogue {
  const kit = KITS[industry];
  return {
    categories: kit.categories,
    items: kit.items.map((item, index): CatalogItem => ({
      id: guid(index + 1),
      type: item.type,
      categoryKey: item.category,
      name: item.name,
      slug: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      summary: item.summary,
      description: undefined,
      priceText: '[price]',
      availability: 'available',
      attributes: item.attributes ?? {},
      image: image(`Placeholder photo of ${item.name}`),
      featured: item.featured ?? false,
    })),
  };
}

export function sampleBusiness(industry: IndustryKey, name?: string): RenderableBusiness {
  const kit = KITS[industry];
  return {
    name: name ?? kit.name,
    tagline: kit.tagline,
    ...SAMPLE_BUSINESS_CONTACT,
    address: `Add your street address, ${kit.city}`,
  };
}

/** Starter content for one section type, for previews and the theme quality gate. */
export function sampleSectionContent(type: SectionType, industry: IndustryKey): unknown {
  return sectionContent(type, KITS[industry], industry);
}

export interface DraftSectionSeed {
  type: SectionType;
  required: boolean;
  content: unknown;
}
export interface DraftPageSeed {
  blueprintKey: string;
  kind: 'standard' | 'landing';
  slug: string;
  title: string;
  navVisible: boolean;
  sections: DraftSectionSeed[];
}

/** The pages and starting content a new draft site is created from. */
export function draftPagesFor(industry: IndustryKey): DraftPageSeed[] {
  const kit = KITS[industry];
  return BLUEPRINTS[industry].pages.map((p) => ({
    blueprintKey: p.blueprintKey,
    kind: p.kind,
    slug: p.slug,
    title: p.title,
    navVisible: p.navVisible,
    sections: p.sections.map((s) => ({ type: s.type, required: s.required, content: sectionContent(s.type, kit, industry) })),
  }));
}

/** A complete sample site for a theme preview. Contains no real business information. */
export function sampleSite(industry: IndustryKey): RenderableSite {
  const pages: RenderablePage[] = draftPagesFor(industry).map((p, pageIndex) => ({
    id: guid(1000 + pageIndex),
    slug: p.slug,
    title: p.title,
    kind: p.kind,
    blueprintKey: p.blueprintKey,
    navVisible: p.navVisible,
    sections: p.sections.map((s, sectionIndex) => ({
      id: guid(2000 + pageIndex * 100 + sectionIndex),
      type: s.type,
      variant: null,
      visible: true,
      content: s.content,
    })),
  }));
  return {
    business: sampleBusiness(industry),
    pages,
    catalogue: buildCatalogue(industry),
    brand: {},
    display: {},
    isSample: true,
  };
}
