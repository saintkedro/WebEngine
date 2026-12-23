import type { CatalogCategory, CatalogItem, CatalogItemType, Catalogue } from './catalogue.ts';
import type { Cta, HoursRow, ImageRef } from './common.ts';
import { BLUEPRINTS, type IndustryKey } from './blueprints.ts';
import type { SectionType } from './sections.ts';
import type { RenderableBusiness, RenderablePage, RenderableSite } from './site.ts';

// Sample content per industry. It serves two purposes: the theme catalogue previews
// and the starting text of a new draft site. Rules (docs/07 section 3, docs/18 Phase 2
// entry): realistic and conversion-ready, never an invented claim, statistic, award or
// testimonial, and every specific that a business must supply is clearly indicated.
// Prices in the catalogue are the placeholder "[price]", never a number.

export const SAMPLE_MEDIA_ID = '00000000-0000-4000-8000-000000000000';

export interface SampleMediaAsset {
  readonly key: string;
  readonly mediaId: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly photographer: string;
  readonly sourceUrl: string;
}

const mediaGuid = (n: number) =>
  `00000000-0000-4000-8000-000000000${String(100 + n).padStart(3, '0')}`;

// Curated photographs under the free Unsplash License (https://unsplash.com/license),
// served locally from apps/web/public/sample-media/ for fast, self-contained previews.
const RAW_SAMPLE_MEDIA: readonly Omit<SampleMediaAsset, 'mediaId' | 'src'>[] = [
  {
    key: 'hospitality-hero',
    width: 1200,
    height: 900,
    photographer: 'Antonio Araujo',
    sourceUrl:
      'https://unsplash.com/photos/rooftop-swimming-pool-and-lounge-area-with-umbrellas-Hg3ebVbSzsc',
  },
  {
    key: 'hospitality-story',
    width: 1200,
    height: 900,
    photographer: 'Rod Long',
    sourceUrl: 'https://unsplash.com/photos/hotel-room-with-wood-paneling-in-stockholm-2P_ifaetDm0',
  },
  {
    key: 'hospitality-room-1',
    width: 1200,
    height: 900,
    photographer: 'Point3D Commercial Imaging Ltd.',
    sourceUrl: 'https://unsplash.com/photos/white-bed-linen-on-bed-oxeCZrodz78',
  },
  {
    key: 'hospitality-room-2',
    width: 1200,
    height: 900,
    photographer: 'Antonio Araujo',
    sourceUrl:
      'https://unsplash.com/photos/a-bedroom-with-a-white-bed-and-a-wooden-headboard-WWYF8Lts8Ho',
  },
  {
    key: 'hospitality-room-3',
    width: 1200,
    height: 900,
    photographer: 'Cytonn Photography',
    sourceUrl: 'https://unsplash.com/photos/a-living-room-with-a-couch-and-a-table-76JYlSoAYM4',
  },
  {
    key: 'hospitality-dining',
    width: 1200,
    height: 900,
    photographer: 'Iason Raissis',
    sourceUrl:
      'https://unsplash.com/photos/a-white-table-topped-with-plates-of-fruit-and-pastries-jLxPs1kBmZI',
  },

  {
    key: 'food-hero',
    width: 1200,
    height: 900,
    photographer: 'Stefan Vladimirov',
    sourceUrl: 'https://unsplash.com/photos/white-plates-with-assorted-foods-Q_Moi2xjieU',
  },
  {
    key: 'food-kitchen',
    width: 1200,
    height: 900,
    photographer: 'Pylyp Sukhenko',
    sourceUrl:
      'https://unsplash.com/photos/chef-chopping-vegetables-in-restaurant-kitchen-y-XZf_TNRms',
  },
  {
    key: 'food-dish-1',
    width: 1200,
    height: 900,
    photographer: 'emy',
    sourceUrl:
      'https://unsplash.com/photos/flat-lay-photography-of-vegetable-soup-on-white-ceramic-cup-XoByiBymX20',
  },
  {
    key: 'food-dish-2',
    width: 1200,
    height: 900,
    photographer: 'Mihir Sabnis',
    sourceUrl:
      'https://unsplash.com/photos/several-skewers-of-chicken-and-vegetables-on-a-grill-FOZbF67e-DE',
  },
  {
    key: 'food-dish-3',
    width: 1200,
    height: 900,
    photographer: 'Chan Yong Sheng',
    sourceUrl: 'https://unsplash.com/photos/roasted-duck-and-pork-rice-dish-g4SvgjuZT58',
  },
  {
    key: 'food-dish-4',
    width: 1200,
    height: 900,
    photographer: 'Sunira Moses',
    sourceUrl:
      'https://unsplash.com/photos/a-plate-of-lobster-shrimp-scallops-and-green-beans-qft0cj-wdF0',
  },

  {
    key: 'retail-hero',
    width: 1200,
    height: 900,
    photographer: 'Clark Street Mercantile',
    sourceUrl: 'https://unsplash.com/photos/clothes-store-interior-P3pI6xzovu0',
  },
  {
    key: 'retail-story',
    width: 1200,
    height: 900,
    photographer: 'Alyssa Strohmann',
    sourceUrl:
      'https://unsplash.com/photos/hanged-top-on-brown-and-white-clothes-horse-TS--uNw-JqE',
  },
  {
    key: 'retail-item-1',
    width: 1200,
    height: 900,
    photographer: 'Tamara Bellis',
    sourceUrl:
      'https://unsplash.com/photos/woman-walking-on-seaside-while-holding-woven-bag-68csPWTnafo',
  },
  {
    key: 'retail-item-2',
    width: 1200,
    height: 900,
    photographer: 'Nimble Made',
    sourceUrl:
      'https://unsplash.com/photos/white-button-up-shirt-on-brown-wooden-table-7RIMS-NMsbc',
  },
  {
    key: 'retail-item-3',
    width: 1200,
    height: 900,
    photographer: 'Mobina Ghazazani',
    sourceUrl: 'https://unsplash.com/photos/a-black-leather-bag-on-a-yellow-background-lnbuoKz2GlM',
  },
  {
    key: 'retail-item-4',
    width: 1200,
    height: 900,
    photographer: 'Mathias Reding',
    sourceUrl:
      'https://unsplash.com/photos/a-person-walking-down-a-sidewalk-carrying-a-basket-EdDlmFJpz2M',
  },

  {
    key: 'estate-hero',
    width: 1200,
    height: 900,
    photographer: 'Avi Werde',
    sourceUrl: 'https://unsplash.com/photos/white-and-brown-concrete-building-hHz4yrvxwlA',
  },
  {
    key: 'estate-story',
    width: 1200,
    height: 900,
    photographer: 'Spacejoy',
    sourceUrl:
      'https://unsplash.com/photos/a-living-room-filled-with-furniture-and-a-mirror-c0JoR_-2x3E',
  },
  {
    key: 'estate-prop-1',
    width: 1200,
    height: 900,
    photographer: 'Aquilion Property',
    sourceUrl:
      'https://unsplash.com/photos/a-room-with-a-table-chairs-and-a-television-hrY-pZqFGyI',
  },
  {
    key: 'estate-prop-2',
    width: 1200,
    height: 900,
    photographer: 'Bernd Dittrich',
    sourceUrl: 'https://unsplash.com/photos/a-view-of-a-building-with-a-lot-of-windows-3dil0Olji38',
  },
  {
    key: 'estate-agent-1',
    width: 800,
    height: 800,
    photographer: 'Julia Potter',
    sourceUrl: 'https://unsplash.com/photos/a-woman-wearing-glasses-and-a-bow-tie-T7XG8QAn0Mw',
  },
  {
    key: 'estate-agent-2',
    width: 800,
    height: 800,
    photographer: 'Filip Rankovic Grobgaard',
    sourceUrl: 'https://unsplash.com/photos/a-man-in-a-suit-standing-in-a-room-WZXvaEjjqRw',
  },

  {
    key: 'services-hero',
    width: 1200,
    height: 900,
    photographer: 'Benjamin Child',
    sourceUrl:
      'https://unsplash.com/photos/oval-brown-wooden-conference-table-and-chairs-inside-conference-room-GWe0dlVD9e0',
  },
  {
    key: 'services-story',
    width: 1200,
    height: 900,
    photographer: 'Cherrydeck',
    sourceUrl:
      'https://unsplash.com/photos/people-sitting-on-chair-in-front-of-laptop-computers-rMILC1PIwM0',
  },
  {
    key: 'services-work-1',
    width: 1200,
    height: 900,
    photographer: 'Scott Graham',
    sourceUrl: 'https://unsplash.com/photos/person-holding-pencil-near-laptop-computer-5fNmWej4tAA',
  },
  {
    key: 'services-work-2',
    width: 1200,
    height: 900,
    photographer: 'Lucas Kepner',
    sourceUrl:
      'https://unsplash.com/photos/architectural-blueprints-with-drafting-tools-Yn8D5B8C-eY',
  },
  {
    key: 'services-team-1',
    width: 800,
    height: 800,
    photographer: 'Leiada Krozjhen',
    sourceUrl:
      'https://unsplash.com/photos/a-woman-sitting-in-a-blue-chair-next-to-a-table-Sjpk4-rZTR0',
  },
  {
    key: 'services-team-2',
    width: 800,
    height: 800,
    photographer: 'Filip Rankovic Grobgaard',
    sourceUrl:
      'https://unsplash.com/photos/a-man-in-a-suit-standing-with-his-arms-crossed-tmwHp7-5LP4',
  },

  {
    key: 'edu-hero',
    width: 1200,
    height: 900,
    photographer: 'Duskfall Crew',
    sourceUrl:
      'https://unsplash.com/photos/modern-building-with-trees-and-checkered-courtyard-JjxE-M9Cs2g',
  },
  {
    key: 'edu-story',
    width: 1200,
    height: 900,
    photographer: 'Nathan Cima',
    sourceUrl:
      'https://unsplash.com/photos/a-classroom-filled-with-lots-of-desks-and-chairs-Qw6wa96IvvQ',
  },
  {
    key: 'edu-library',
    width: 1200,
    height: 900,
    photographer: 'Eliott Reyna',
    sourceUrl: 'https://unsplash.com/photos/woman-reading-book-kcT-7cirBEw',
  },
  {
    key: 'edu-science',
    width: 1200,
    height: 900,
    photographer: 'Ousa Chea',
    sourceUrl: 'https://unsplash.com/photos/white-microscope-on-top-of-black-table-gKUC4TMhOiY',
  },
  {
    key: 'edu-sports',
    width: 1200,
    height: 900,
    photographer: 'Yanhao Fang',
    sourceUrl:
      'https://unsplash.com/photos/curving-red-running-track-with-white-lane-lines-X--fADxhNIs',
  },
  {
    key: 'edu-staff-1',
    width: 800,
    height: 800,
    photographer: 'Fatima Yusuf',
    sourceUrl: 'https://unsplash.com/photos/a-close-up-of-a-person-smiling-fXT5DT3oC_0',
  },
];

export const SAMPLE_MEDIA_ASSETS: readonly SampleMediaAsset[] = RAW_SAMPLE_MEDIA.map(
  (entry, i) => ({
    ...entry,
    mediaId: mediaGuid(i + 1),
    src: `/sample-media/${entry.key}.jpg`,
  }),
);

const MEDIA_BY_KEY = new Map<string, SampleMediaAsset>(SAMPLE_MEDIA_ASSETS.map((a) => [a.key, a]));
const MEDIA_BY_ID = new Map<string, SampleMediaAsset>(
  SAMPLE_MEDIA_ASSETS.map((a) => [a.mediaId, a]),
);

function mediaRef(key: string, alt: string): ImageRef {
  const asset = MEDIA_BY_KEY.get(key);
  return { mediaId: asset ? asset.mediaId : SAMPLE_MEDIA_ID, alt, decorative: false };
}

/** Resolves sample media IDs to self-hosted preview photography. Used only on sample previews. */
export function resolveSampleMedia(
  ref: ImageRef,
): { src: string; width: number; height: number } | null {
  const asset = MEDIA_BY_ID.get(ref.mediaId);
  if (asset) return { src: asset.src, width: asset.width, height: asset.height };
  if (ref.mediaId === SAMPLE_MEDIA_ID) {
    const fallback = SAMPLE_MEDIA_ASSETS[0]!;
    return { src: fallback.src, width: fallback.width, height: fallback.height };
  }
  return null;
}

const INDUSTRY_HERO_KEY: Record<IndustryKey, string> = {
  hotels_hospitality: 'hospitality-hero',
  restaurants_food: 'food-hero',
  retail_fashion: 'retail-hero',
  real_estate: 'estate-hero',
  professional_services: 'services-hero',
  schools_education: 'edu-hero',
};

/** Returns the sample hero photograph for an industry, for theme catalogue cards. */
export function sampleHeroMediaForIndustry(industry: IndustryKey): SampleMediaAsset {
  return MEDIA_BY_KEY.get(INDUSTRY_HERO_KEY[industry]) ?? SAMPLE_MEDIA_ASSETS[0]!;
}

const guid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const page = (slug: string): Cta['target'] => ({ kind: 'page', slug });
const button = (label: string, target: Cta['target']): Cta => ({ label, target });

interface ItemSeed {
  category: string;
  type: CatalogItemType;
  name: string;
  summary: string;
  mediaKey: string;
  featured?: boolean;
  attributes?: Record<string, string | number | boolean>;
}

interface Kit {
  name: string;
  tagline: string;
  city: string;
  heroMedia: string;
  storyMedia: string;
  galleryMedia: { key: string; alt: string; caption: string }[];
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
    collections?: { title: string; description: string; mediaKey: string }[];
    specials?: { title: string; description: string }[];
    people?: { name: string; role: string; bio: string; mediaKey: string }[];
    services?: { title: string; body: string }[];
    credentials?: { title: string; issuer: string }[];
    portfolio?: { title: string; description: string; mediaKey: string }[];
    programmes?: { title: string; level: string; summary: string }[];
    steps?: { title: string; body: string }[];
    facilities?: { title: string; body: string; mediaKey: string }[];
    notices?: { title: string; dateText: string; body: string }[];
    amenities?: { title: string; body: string }[];
    offers?: { title: string; body: string }[];
  };
}

const WEEK_HOURS: HoursRow[] = [
  ...(['mon', 'tue', 'wed', 'thu', 'fri'] as const).map((day) => ({
    day,
    closed: false,
    opens: '09:00',
    closes: '17:00',
  })),
  { day: 'sat', closed: false, opens: '10:00', closes: '14:00' },
  { day: 'sun', closed: true },
];

const LONG_HOURS: HoursRow[] = [
  ...(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const).map((day) => ({
    day,
    closed: false,
    opens: '11:00',
    closes: '21:00',
  })),
  { day: 'sun', closed: false, opens: '12:00', closes: '18:00' },
];

const KITS: Record<IndustryKey, Kit> = {
  retail_fashion: {
    name: 'Sample Boutique',
    tagline: 'Ready-to-wear clothing, tailored sets and everyday accessories',
    city: 'Lagos',
    heroMedia: 'retail-hero',
    storyMedia: 'retail-story',
    galleryMedia: [
      {
        key: 'retail-item-1',
        alt: 'Summer dress and woven bag look',
        caption: 'Everyday occasion look — add fabric and sizing notes',
      },
      {
        key: 'retail-item-2',
        alt: 'Crisp tailored shirt laid out on wood',
        caption: ' Breathable tailoring — add colourways available',
      },
      {
        key: 'retail-item-3',
        alt: 'Structured leather shoulder bag',
        caption: 'Leather goods — add dimensions and care guide',
      },
      {
        key: 'retail-item-4',
        alt: 'Handwoven market basket tote',
        caption: 'Handcrafted accessories — add materials',
      },
      {
        key: 'retail-story',
        alt: 'Curated clothing rail in studio',
        caption: 'New season rail — add arrival dates',
      },
      {
        key: 'retail-hero',
        alt: 'Inside the boutique showroom',
        caption: 'In-store fitting and personal styling',
      },
    ],
    hero: {
      eyebrow: 'New season collection',
      headline: 'Clothing and accessories, chosen with care',
      sub: 'Introduce what your shop carries, who you dress and how customers can order in store or directly on WhatsApp.',
      cta: button('Shop the collection', page('products')),
      secondary: button('Explore the lookbook', page('lookbook')),
    },
    about: {
      heading: 'Crafted for everyday confidence',
      body: 'Share how your shop started, the fabrics and makers you choose, and why customers return. Keep it personal and specific — your own story builds trust faster than generic slogans.',
    },
    features: [
      {
        title: 'Instant WhatsApp ordering',
        body: 'Customers tap any piece to message your team with the item name, size and colour.',
      },
      {
        title: 'Nationwide & city dispatch',
        body: 'State the areas you deliver to, dispatch days and how delivery fees are confirmed.',
      },
      {
        title: 'Clear size & exchange help',
        body: 'Explain your size guide and straightforward exchange terms before customers buy.',
      },
    ],
    categories: [
      { key: 'womenswear', name: 'Womenswear' },
      { key: 'menswear', name: 'Menswear' },
      { key: 'accessories', name: 'Accessories' },
    ],
    items: [
      {
        category: 'womenswear',
        type: 'product',
        name: 'Printed wrap dress',
        mediaKey: 'retail-item-1',
        summary:
          'Fluid silhouette for day-to-evening wear. Add fabric composition and available prints.',
        featured: true,
        attributes: { sizes: 'S to XL', fit: 'Relaxed wrap' },
      },
      {
        category: 'womenswear',
        type: 'product',
        name: 'Tailored two-piece set',
        mediaKey: 'retail-story',
        summary: 'Structured co-ord set designed to be worn together or styled separately.',
        featured: true,
        attributes: { sizes: 'S to L' },
      },
      {
        category: 'menswear',
        type: 'product',
        name: 'Short-sleeve shirt',
        mediaKey: 'retail-item-2',
        summary: 'Breathable button-up cut for warm weather and smart-casual occasions.',
        featured: true,
        attributes: { sizes: 'M to XXL' },
      },
      {
        category: 'menswear',
        type: 'product',
        name: 'Linen trousers',
        mediaKey: 'retail-hero',
        summary: 'Easy tapered cut with clean tailoring. Add leg length and colour options.',
        attributes: { sizes: '30 to 38' },
      },
      {
        category: 'accessories',
        type: 'product',
        name: 'Leather belt',
        mediaKey: 'retail-item-3',
        summary: 'Full-grain strap with classic hardware. Add widths and finishes.',
        featured: true,
      },
      {
        category: 'accessories',
        type: 'product',
        name: 'Woven tote bag',
        mediaKey: 'retail-item-4',
        summary: 'Roomy everyday carry woven for durability. Add dimensions and strap drop.',
      },
    ],
    banner: {
      headline: 'Checking a size or colour?',
      body: 'Send us the item name and your measurements — we reply quickly with availability.',
      cta: button('Message our team', page('contact')),
    },
    landing: {
      headline: 'Seasonal wardrobe release',
      sub: 'Highlight a limited capsule, festive edit or bundle offer in one clear sentence.',
      body: 'Outline exactly what pieces are included in this release, how customers reserve their size and when dispatch begins.',
      highlights: [
        'Curated pieces ready to ship',
        'Direct WhatsApp size consultation',
        'Clear reservation & dispatch window',
      ],
      valid: 'Offer window: add start and closing dates here',
      cta: 'Order on WhatsApp',
      benefits: [
        {
          title: 'Personal sizing check',
          body: 'Confirm exact measurements with our team before completing your order.',
        },
        {
          title: 'Reserved while you decide',
          body: 'Explain how long an enquired item is held during payment confirmation.',
        },
        {
          title: 'Careful packaging',
          body: 'Describe how orders are packed for doorstep or gift delivery.',
        },
      ],
    },
    faq: [],
    hours: WEEK_HOURS,
    lists: {
      collections: [
        {
          title: 'Everyday essentials',
          description: 'Easy, breathable silhouettes made for workdays and weekends.',
          mediaKey: 'retail-item-2',
        },
        {
          title: 'Occasion & resort',
          description: 'Statement cuts and rich textures for celebrations and getaways.',
          mediaKey: 'retail-item-1',
        },
        {
          title: 'Leather & woven goods',
          description: 'Finishing pieces crafted to pair effortlessly with every outfit.',
          mediaKey: 'retail-item-3',
        },
      ],
    },
  },

  restaurants_food: {
    name: 'Sample Kitchen',
    tagline: 'Freshly prepared dining, platters and event catering',
    city: 'Abuja',
    heroMedia: 'food-hero',
    storyMedia: 'food-kitchen',
    galleryMedia: [
      {
        key: 'food-dish-1',
        alt: 'Warm spiced soup served in ceramic bowl',
        caption: 'House starter — add main ingredients',
      },
      {
        key: 'food-dish-2',
        alt: 'Chargrilled skewers fresh off the flame',
        caption: 'From the grill — add spice level',
      },
      {
        key: 'food-dish-3',
        alt: 'Signature rice platter with roasted poultry',
        caption: 'House main — add accompaniments',
      },
      {
        key: 'food-dish-4',
        alt: 'Grilled seafood plate with seasonal greens',
        caption: 'Coastal platter — add catch of the day',
      },
      {
        key: 'food-kitchen',
        alt: 'Chef preparing fresh ingredients in the kitchen',
        caption: 'Prepared fresh to order in our kitchen',
      },
      {
        key: 'food-hero',
        alt: 'Shared dining table spread',
        caption: 'Group tables and private celebration platters',
      },
    ],
    hero: {
      eyebrow: 'Open daily for lunch & dinner',
      headline: 'Good food, cooked fresh and served with warmth',
      sub: 'Tell guests what your kitchen is known for — and let them book a table or place a takeaway enquiry in seconds.',
      cta: button('Reserve a table', page('contact')),
      secondary: button('Explore the menu', page('menu')),
    },
    about: {
      heading: 'Inside our kitchen',
      body: 'Share your culinary philosophy, how you source produce and spices, and what guests can expect when they sit down with family, friends or colleagues.',
    },
    features: [
      {
        title: 'Welcoming dining room',
        body: 'Describe your indoor or terrace seating, group tables and parking.',
      },
      {
        title: 'Takeaway & pre-orders',
        body: 'Explain how guests pre-order meals for pickup or dispatch.',
      },
      {
        title: 'Event & office catering',
        body: 'Detail custom trays, celebration menus and advance notice needed.',
      },
    ],
    categories: [
      { key: 'starters', name: 'Starters & small plates' },
      { key: 'mains', name: 'Signature mains' },
      { key: 'drinks', name: 'House drinks' },
    ],
    items: [
      {
        category: 'starters',
        type: 'menu_item',
        name: 'Pepper soup',
        mediaKey: 'food-dish-1',
        summary: 'Aromatic broth simmered with traditional spices and herbs. Add protein options.',
        attributes: { spice: 'Hot' },
      },
      {
        category: 'starters',
        type: 'menu_item',
        name: 'Suya skewers',
        mediaKey: 'food-dish-2',
        summary: 'Flame-grilled skewers dusted with roasted groundnut spice and fresh onions.',
      },
      {
        category: 'mains',
        type: 'menu_item',
        name: 'Jollof rice with chicken',
        mediaKey: 'food-dish-3',
        summary: 'Smoky party-style tomato rice served with seasoned grilled chicken and plantain.',
        featured: true,
      },
      {
        category: 'mains',
        type: 'menu_item',
        name: 'Grilled fish with plantain',
        mediaKey: 'food-dish-4',
        summary:
          'Whole marinated fish chargrilled to order with sweet fried plantain and pepper sauce.',
        featured: true,
      },
      {
        category: 'mains',
        type: 'menu_item',
        name: 'Vegetable stir-fry',
        mediaKey: 'food-kitchen',
        summary: 'Crisp seasonal greens tossed in house savoury glaze.',
        attributes: { vegetarian: true },
      },
      {
        category: 'drinks',
        type: 'menu_item',
        name: 'Zobo',
        mediaKey: 'food-hero',
        summary: 'Chilled hibiscus infusion brewed with ginger, pineapple and warm spices.',
      },
      {
        category: 'drinks',
        type: 'menu_item',
        name: 'Fresh juice',
        mediaKey: 'food-hero',
        summary: 'Cold-pressed daily from seasonal fruit with no added sugar.',
      },
    ],
    banner: {
      headline: 'Planning dinner or a group gathering?',
      body: 'Send your preferred date, time and party size and our host team will confirm your table.',
      cta: button('Book a table', page('contact')),
    },
    landing: {
      headline: 'Celebration platters & group dining',
      sub: 'Promote a festive menu, weekend brunch or office catering package in one clear offer.',
      body: 'List the courses or platters included, how many guests it serves and how early reservations or catering orders should be placed.',
      highlights: [
        'Prepared fresh for your scheduled time',
        'Customisable spice & dietary options',
        'Dedicated host confirmation',
      ],
      valid: 'Availability: add days and booking notice here',
      cta: 'Enquire now',
      benefits: [
        {
          title: 'Generous sharing portions',
          body: 'State how many guests each platter or set menu comfortably feeds.',
        },
        {
          title: 'On-time pickup or table setup',
          body: 'Explain how your team coordinates timing for smooth hosting.',
        },
        {
          title: 'Tailored to your guests',
          body: 'Note how vegetarian, mild or allergen requests are handled.',
        },
      ],
    },
    faq: [],
    hours: LONG_HOURS,
    lists: {
      specials: [
        {
          title: 'Chef’s lunch pairing',
          description: 'Describe your midday main and drink pairing and which weekdays it runs.',
        },
        {
          title: 'Weekend grill platter',
          description: 'Describe your sharing grill board for families and groups.',
        },
        {
          title: 'Seasonal house special',
          description: 'Highlight a signature dish made with peak-season ingredients.',
        },
      ],
    },
  },

  real_estate: {
    name: 'Sample Properties',
    tagline: 'Verified residential sales, lettings and commercial spaces',
    city: 'Port Harcourt',
    heroMedia: 'estate-hero',
    storyMedia: 'estate-story',
    galleryMedia: [
      {
        key: 'estate-hero',
        alt: 'Contemporary detached house exterior',
        caption: 'Detached residences — add neighbourhood',
      },
      {
        key: 'estate-story',
        alt: 'Sunlit open-plan living and dining space',
        caption: 'Modern interiors — add finishing details',
      },
      {
        key: 'estate-prop-1',
        alt: 'Serviced apartment lounge and dining area',
        caption: 'Serviced lettings — add service charge scope',
      },
      {
        key: 'estate-prop-2',
        alt: 'Glass-fronted commercial office building',
        caption: 'Commercial suites — add floor plate sizes',
      },
      {
        key: 'estate-hero',
        alt: 'Gated residential development frontage',
        caption: 'Estate infrastructure — add access and security',
      },
      {
        key: 'estate-story',
        alt: 'Show home reception room',
        caption: 'Private accompanied viewings by appointment',
      },
    ],
    hero: {
      eyebrow: 'Residential, land & commercial listings',
      headline: 'Find the right property with clear guidance at every step',
      sub: 'Show buyers, tenants and landlords the neighbourhoods you cover — and turn browsing into booked property viewings.',
      cta: button('Browse listings', page('properties')),
      secondary: button('Speak with an advisor', page('contact')),
    },
    about: {
      heading: 'Local market knowledge, transparent process',
      body: 'Introduce your agency, the districts you specialise in and how you verify documentation, conduct viewings and support clients from enquiry to keys handed over.',
    },
    features: [
      {
        title: 'Sales & acquisitions',
        body: 'Explain how you guide buyers through inspections, title checks and closing.',
      },
      {
        title: 'Residential & corporate lettings',
        body: 'Detail how you match vetted tenants with well-maintained homes and offices.',
      },
      {
        title: 'Property management',
        body: 'Outline maintenance, rent administration and reporting for property owners.',
      },
    ],
    categories: [
      { key: 'for-sale', name: 'For sale' },
      { key: 'to-let', name: 'To let' },
    ],
    items: [
      {
        category: 'for-sale',
        type: 'property',
        name: 'Four-bedroom detached house',
        mediaKey: 'estate-hero',
        summary:
          'Contemporary family home with private compound and en-suite bedrooms. Add district and title type.',
        featured: true,
        attributes: { bedrooms: 4, bathrooms: 4, location: 'Add neighbourhood' },
      },
      {
        category: 'for-sale',
        type: 'property',
        name: 'Residential plot',
        mediaKey: 'estate-prop-2',
        summary:
          'Dry, accessible parcel in a planned layout. Add square metres and survey documentation.',
        featured: true,
        attributes: { size: 'Add plot size', location: 'Add neighbourhood' },
      },
      {
        category: 'to-let',
        type: 'property',
        name: 'Two-bedroom apartment',
        mediaKey: 'estate-prop-1',
        summary:
          'Bright serviced apartment with modern kitchen and backup power. Add service details.',
        featured: true,
        attributes: { bedrooms: 2, bathrooms: 2, location: 'Add neighbourhood' },
      },
      {
        category: 'to-let',
        type: 'property',
        name: 'Office space',
        mediaKey: 'estate-story',
        summary: 'Open-plan commercial suite with parking and main-road access. Add floor area.',
        attributes: { location: 'Add business district' },
      },
    ],
    banner: {
      headline: 'Ready to schedule a private viewing?',
      body: 'Tell us which listing caught your eye or share your brief — an advisor will arrange inspection times.',
      cta: button('Book a viewing', page('contact')),
    },
    landing: {
      headline: 'Featured residential development',
      sub: 'Present an off-plan estate, new block release or flagship commercial listing on a dedicated page.',
      body: 'Detail the location, unit types, infrastructure, title documentation and milestone schedule using only verifiable facts.',
      highlights: [
        'Clear neighbourhood & access details',
        'Documented title & inspection process',
        'Flexible private viewing appointments',
      ],
      valid: 'Release status: add available units or phase dates',
      cta: 'Request brochure & viewing',
      benefits: [
        {
          title: 'Guided site inspection',
          body: 'Walk the property or development in person with the lead advisor.',
        },
        {
          title: 'Clear documentation checklist',
          body: 'Know every document provided before making a commitment.',
        },
        {
          title: 'Direct advisor access',
          body: 'Speak directly with the agent handling the instruction.',
        },
      ],
    },
    faq: [],
    hours: WEEK_HOURS,
    lists: {
      people: [
        {
          name: 'Advisor name',
          role: 'Lead Sales Advisor',
          bio: 'Add qualifications, focus neighbourhoods and residential sales brief.',
          mediaKey: 'estate-agent-1',
        },
        {
          name: 'Advisor name',
          role: 'Lettings & Management Lead',
          bio: 'Add corporate and residential lettings portfolio focus.',
          mediaKey: 'estate-agent-2',
        },
      ],
    },
  },

  professional_services: {
    name: 'Sample Advisory',
    tagline: 'Practical legal, financial and business advisory for growing organisations',
    city: 'Lagos',
    heroMedia: 'services-hero',
    storyMedia: 'services-story',
    galleryMedia: [
      {
        key: 'services-hero',
        alt: 'Client consultation room',
        caption: 'Boardroom and virtual consultations',
      },
      {
        key: 'services-story',
        alt: 'Advisory team reviewing strategy',
        caption: 'Structured engagements',
      },
      {
        key: 'services-work-1',
        alt: 'Financial and operational review desk',
        caption: 'Clear written deliverables',
      },
      {
        key: 'services-work-2',
        alt: 'Project planning documents',
        caption: 'Agreed milestones and scope',
      },
      { key: 'services-team-1', alt: 'Advisor in office', caption: 'Senior-led client teams' },
      { key: 'services-team-2', alt: 'Practice partner', caption: 'Responsive communication' },
    ],
    hero: {
      eyebrow: 'Business & specialist advisory',
      headline: 'Clear, dependable advice when decisions matter',
      sub: 'Explain the exact business, legal, financial or technical problems your practice solves — and invite prospects to book an initial consultation.',
      cta: button('Book a consultation', page('contact')),
      secondary: button('Review our services', page('services')),
    },
    about: {
      heading: 'How our practice works with clients',
      body: 'Describe your firm’s focus, professional standards and who leads client work. State only documented qualifications, memberships and experience.',
    },
    features: [
      {
        title: 'Focused discovery call',
        body: 'We listen to your situation, clarify priorities and confirm whether we are the right fit.',
      },
      {
        title: 'Written scope & fees upfront',
        body: 'Every engagement begins with a clear written scope, timeline and fee structure.',
      },
      {
        title: 'Direct senior accountability',
        body: 'Know exactly who leads your matter and when you will receive progress updates.',
      },
    ],
    categories: [{ key: 'services', name: 'Services' }],
    items: [],
    banner: {
      headline: 'Have a matter or project to discuss?',
      body: 'Share a brief outline of your needs and we will propose a time for an initial consultation.',
      cta: button('Request a consultation', page('contact')),
    },
    landing: {
      headline: 'Structured diagnostic & consultation',
      sub: 'Introduce a fixed-scope review, compliance check or strategy session in one clear sentence.',
      body: 'Explain who this session is designed for, what questions it answers, how long it runs and what written summary or roadmap the client walks away with.',
      highlights: [
        'Pre-session preparation checklist',
        'Focused senior advisor consultation',
        'Written action summary & next steps',
      ],
      valid: 'Booking slots: add weekly availability details',
      cta: 'Request a consultation',
      benefits: [
        {
          title: 'Clarity on priorities',
          body: 'Identify the highest-priority risks and opportunities first.',
        },
        {
          title: 'Plain-language recommendations',
          body: 'Receive practical options without unnecessary jargon.',
        },
        {
          title: 'No-surprise next steps',
          body: 'Understand timelines and scope before any ongoing work starts.',
        },
      ],
    },
    faq: [
      {
        question: 'How do we begin working together?',
        answer:
          'Send a short enquiry through our consultation form or call the office. We schedule an initial conversation to understand your goals.',
      },
      {
        question: 'How are fees structured?',
        answer:
          'Explain whether you work on fixed-scope proposals, retainers or milestone schedules, and when quotes are issued.',
      },
      {
        question: 'What should I prepare before our first meeting?',
        answer:
          'List any helpful background documents or context that makes the first meeting productive.',
      },
    ],
    hours: WEEK_HOURS,
    lists: {
      services: [
        {
          title: 'Advisory & strategy',
          body: 'Describe who this service helps, the problems it resolves and the typical deliverable.',
        },
        {
          title: 'Compliance & governance',
          body: 'Outline ongoing regulatory, accounting or operational support for organisations.',
        },
        {
          title: 'Transactions & project support',
          body: 'Explain how you guide clients through contracts, launches or complex projects.',
        },
      ],
      people: [
        {
          name: 'Partner name',
          role: 'Managing Partner',
          bio: 'Add documented qualifications, practice focus and professional memberships.',
          mediaKey: 'services-team-1',
        },
        {
          name: 'Lead consultant name',
          role: 'Senior Advisor',
          bio: 'Add background, sector experience and client responsibilities.',
          mediaKey: 'services-team-2',
        },
      ],
      credentials: [
        { title: 'Professional body membership or licence', issuer: 'Issuing institution' },
        { title: 'Specialist accreditation or qualification', issuer: 'Awarding body' },
      ],
      portfolio: [
        {
          title: 'Representative engagement one',
          description:
            'Summarise the client challenge and work delivered (with client permission or anonymised).',
          mediaKey: 'services-work-1',
        },
        {
          title: 'Representative engagement two',
          description: 'Summarise the approach taken and practical outcome achieved.',
          mediaKey: 'services-work-2',
        },
      ],
    },
  },

  schools_education: {
    name: 'Sample School',
    tagline: 'Nursery, primary and secondary education built on care and curiosity',
    city: 'Ibadan',
    heroMedia: 'edu-hero',
    storyMedia: 'edu-story',
    galleryMedia: [
      {
        key: 'edu-hero',
        alt: 'School campus courtyard surrounded by trees',
        caption: 'Welcoming, secure campus grounds',
      },
      {
        key: 'edu-story',
        alt: 'Bright classroom arranged for active learning',
        caption: 'Light-filled classrooms',
      },
      {
        key: 'edu-library',
        alt: 'Student reading in the school library',
        caption: 'Dedicated reading & research library',
      },
      {
        key: 'edu-science',
        alt: 'Microscope on laboratory bench',
        caption: 'Hands-on science & ICT labs',
      },
      {
        key: 'edu-sports',
        alt: 'Outdoor athletics track and playing field',
        caption: 'Athletics track & team sports',
      },
      {
        key: 'edu-staff-1',
        alt: 'Smiling school educator',
        caption: 'Attentive teaching & pastoral staff',
      },
    ],
    hero: {
      eyebrow: 'Admissions & campus visits',
      headline: 'A supportive place to learn, grow and thrive',
      sub: 'Welcome families, share your educational approach and make it effortless for parents to book a school tour or start an admission enquiry.',
      cta: button('Explore admissions', page('programmes')),
      secondary: button('Book a campus visit', page('contact')),
    },
    about: {
      heading: 'Our ethos and learning community',
      body: 'Tell parents about your school’s values, teaching standards, class environment and relevant ministry approvals or accreditations.',
    },
    features: [
      {
        title: 'Structured curriculum',
        body: 'Describe the national or blended curriculum your pupils follow at each stage.',
      },
      {
        title: 'Attentive pastoral care',
        body: 'Explain how teachers support pupil wellbeing, safety and parent communication.',
      },
      {
        title: 'Co-curricular clubs & sport',
        body: 'Highlight music, STEM, debate, arts and athletics beyond the classroom.',
      },
    ],
    categories: [],
    items: [],
    banner: {
      headline: 'See the school in person',
      body: 'Arrange a guided tour with our admissions team and meet our educators.',
      cta: button('Start admission enquiry', page('contact')),
    },
    landing: {
      headline: 'Term admissions & open day',
      sub: 'Give parents every detail for the upcoming intake on one clear page.',
      body: 'State which year groups currently have places, key assessment or open-day dates, and how families submit an enquiry.',
      highlights: [
        'Year groups open for entry',
        'Guided family campus tours',
        'Clear step-by-step admissions timeline',
      ],
      valid: 'Application deadline: add date here',
      cta: 'Enquire about admission',
      benefits: [
        {
          title: 'Personal campus tour',
          body: 'Visit classrooms, laboratories and play areas during a school day.',
        },
        {
          title: 'Meet academic leaders',
          body: 'Discuss your child’s stage, interests and learning support.',
        },
        {
          title: 'Transparent fee & term guide',
          body: 'Receive the full prospectus and term calendar promptly.',
        },
      ],
    },
    faq: [],
    hours: WEEK_HOURS,
    lists: {
      people: [
        {
          name: 'Head of School',
          role: 'Principal / Head Teacher',
          bio: 'Add qualifications, teaching background and welcome note to parents.',
          mediaKey: 'edu-staff-1',
        },
        {
          name: 'Academic Coordinator',
          role: 'Head of Academics',
          bio: 'Add curriculum leadership and pastoral responsibilities.',
          mediaKey: 'services-team-2',
        },
      ],
      programmes: [
        {
          title: 'Early Years & Nursery',
          level: 'Add age range',
          summary:
            'Play-led foundational literacy, numeracy and social confidence in a nurturing setting.',
        },
        {
          title: 'Primary School',
          level: 'Add classes',
          summary:
            'Strong core subjects, reading fluency, practical science and creative expression.',
        },
        {
          title: 'Secondary College',
          level: 'Add classes',
          summary: 'Rigorous subject depth, laboratory work, leadership and examination readiness.',
        },
      ],
      steps: [
        {
          title: 'Submit an admissions enquiry',
          body: 'Complete the short form or call the admissions desk with your child’s age and entry term.',
        },
        {
          title: 'Visit the campus',
          body: 'Tour classrooms and facilities and meet the head of the relevant section.',
        },
        {
          title: 'Application & placement check',
          body: 'Submit previous school reports and complete the age-appropriate placement visit.',
        },
        {
          title: 'Offer & enrolment welcome',
          body: 'Receive your admission letter, term calendar and uniform & orientation pack.',
        },
      ],
      facilities: [
        {
          title: 'Modern classrooms',
          body: 'Bright, ventilated learning spaces arranged for focused teaching and group work.',
          mediaKey: 'edu-story',
        },
        {
          title: 'Library & Science Labs',
          body: 'Dedicated spaces for quiet reading, research and practical laboratory discovery.',
          mediaKey: 'edu-science',
        },
        {
          title: 'Athletics & Sports Grounds',
          body: 'Outdoor track and court facilities for physical education and house competitions.',
          mediaKey: 'edu-sports',
        },
      ],
      notices: [
        {
          title: 'Upcoming Term Dates',
          dateText: 'Add term dates',
          body: 'Publish resumption, mid-term break and end-of-term dates for families.',
        },
        {
          title: 'Prospective Parents Open Day',
          dateText: 'Add open day date',
          body: 'Share arrival times, campus tour schedule and how to reserve a spot.',
        },
      ],
    },
  },

  hotels_hospitality: {
    name: 'Sample Guesthouse',
    tagline: 'Restful rooms, attentive hospitality and effortless direct booking enquiries',
    city: 'Calabar',
    heroMedia: 'hospitality-hero',
    storyMedia: 'hospitality-story',
    galleryMedia: [
      {
        key: 'hospitality-hero',
        alt: 'Poolside terrace with loungers and parasols',
        caption: 'Poolside lounge & sunlit terrace',
      },
      {
        key: 'hospitality-room-1',
        alt: 'Crisp white bed linen in standard guest room',
        caption: 'Restful standard rooms',
      },
      {
        key: 'hospitality-room-2',
        alt: 'Wood-accented deluxe king bedroom',
        caption: 'Spacious deluxe suites',
      },
      {
        key: 'hospitality-room-3',
        alt: 'Open living area in family apartment suite',
        caption: 'Family & extended-stay suites',
      },
      {
        key: 'hospitality-dining',
        alt: 'Fresh morning breakfast spread with fruit and pastries',
        caption: 'Morning breakfast & dining',
      },
      {
        key: 'hospitality-story',
        alt: 'Warm timber-lined guest lounge',
        caption: 'Quiet lounges for work or relaxation',
      },
    ],
    hero: {
      eyebrow: 'Direct stays & group bookings',
      headline: 'A calm, comfortable stay from check-in to departure',
      sub: 'Show guests your rooms, amenities and location — and capture direct booking enquiries without commission middlemen.',
      cta: button('Explore our rooms', page('rooms')),
      secondary: button('Send booking dates', page('contact')),
    },
    about: {
      heading: 'Thoughtful comfort, warm local welcome',
      body: 'Tell guests about your property, how close you are to key landmarks or business districts, and what makes a night or week with you restful and reliable.',
    },
    features: [
      {
        title: 'Convenient location',
        body: 'Note proximity to business districts, attractions or airport transfers.',
      },
      {
        title: '24-hour guest support',
        body: 'Describe check-in times, power backup, security and front-desk assistance.',
      },
      {
        title: 'Fresh dining & lounge',
        body: 'Highlight breakfast service, room dining and evening refreshments.',
      },
    ],
    categories: [{ key: 'rooms', name: 'Rooms & suites' }],
    items: [
      {
        category: 'rooms',
        type: 'room',
        name: 'Standard room',
        mediaKey: 'hospitality-room-1',
        summary:
          'Quiet, air-conditioned room with crisp linen, work desk and en-suite shower. Ideal for solo or business stays.',
        featured: true,
        attributes: { sleeps: 2, bed: 'Queen bed' },
      },
      {
        category: 'rooms',
        type: 'room',
        name: 'Deluxe room',
        mediaKey: 'hospitality-room-2',
        summary:
          'Generous floor space, seating corner and upgraded amenities for couples or longer stays.',
        featured: true,
        attributes: { sleeps: 2, bed: 'King bed' },
      },
      {
        category: 'rooms',
        type: 'room',
        name: 'Family suite',
        mediaKey: 'hospitality-room-3',
        summary:
          'Separate lounge area and multi-guest sleeping arrangement suited to families and extended visits.',
        attributes: { sleeps: 4, layout: 'Bedroom + lounge' },
      },
    ],
    banner: {
      headline: 'Checking dates for an upcoming trip?',
      body: 'Send your check-in date, nights and guest count — our reservations desk replies promptly with availability.',
      cta: button('Check availability', page('contact')),
    },
    landing: {
      headline: 'Weekend retreat & group stay package',
      sub: 'Promote a weekend getaway, conference block or festive stay offer on a focused booking page.',
      body: 'Detail the room categories, meals or late check-out perks included, valid travel dates and how guests confirm their reservation.',
      highlights: [
        'Direct reservation support',
        'Clear inclusions & check-in times',
        'Tailored options for couples, families or teams',
      ],
      valid: 'Valid stay dates: add dates here',
      cta: 'Make a booking enquiry',
      benefits: [
        {
          title: 'Direct communication',
          body: 'Confirm room preferences, arrival times or transfer needs directly with reception.',
        },
        {
          title: 'Flexible group arrangements',
          body: 'Coordinate multiple rooms for weddings, retreats or corporate visits.',
        },
        {
          title: 'Thoughtful stay extras',
          body: 'Outline breakfast, poolside access or late check-out options.',
        },
      ],
    },
    faq: [],
    hours: LONG_HOURS,
    lists: {
      amenities: [
        {
          title: 'High-speed Wi-Fi',
          body: 'Describe coverage across guest rooms, lounge and workspace areas.',
        },
        {
          title: 'Secure on-site parking',
          body: 'Detail gated parking and round-the-clock premises security.',
        },
        {
          title: 'Morning breakfast',
          body: 'Share what is served each morning and dining room hours.',
        },
        {
          title: 'Uninterrupted climate & power',
          body: 'Note air conditioning and reliable backup power arrangements.',
        },
      ],
      offers: [
        {
          title: 'Weekend escape',
          body: 'Describe your Friday-to-Sunday stay package and any dining or late check-out perks.',
        },
        {
          title: 'Corporate & group rates',
          body: 'Explain multi-room or extended-stay rates for visiting teams and events.',
        },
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
  const form = {
    heading: 'Send us a message',
    intro: 'Share a few details below and our team will get back to you promptly.',
    submitLabel: 'Send enquiry',
    consentText: FORM_CONSENT,
  };
  switch (type) {
    case 'hero':
      return {
        eyebrow: kit.hero.eyebrow,
        headline: kit.hero.headline,
        subheadline: kit.hero.sub,
        image: mediaRef(kit.heroMedia, `${kit.name} featured showcase`),
        primaryCta: kit.hero.cta,
        secondaryCta: kit.hero.secondary,
      };
    case 'rich_text':
      return { heading: kit.about.heading, blocks: [{ type: 'paragraph', text: kit.about.body }] };
    case 'image_text':
      return {
        heading: kit.about.heading,
        body: kit.about.body,
        image: mediaRef(kit.storyMedia, `${kit.name} interior and team at work`),
        cta: button('Get in touch', page('contact')),
      };
    case 'feature_list':
      return {
        heading: 'Why choose us',
        intro: 'Clear standards and straightforward service from first enquiry onward.',
        items: kit.features,
      };
    case 'gallery':
    case 'food_gallery':
      return {
        heading: 'Gallery',
        images: kit.galleryMedia.map((g) => ({
          image: mediaRef(g.key, g.alt),
          caption: g.caption.trim(),
        })),
      };
    case 'testimonials':
      throw new Error('Sample content never includes testimonials');
    case 'faq':
      return { heading: 'Frequently asked questions', items: list(kit.faq, 'faq') };
    case 'cta_banner':
      return { headline: kit.banner.headline, body: kit.banner.body, cta: kit.banner.cta };
    case 'contact_block':
      return {
        heading: 'Direct contact & location',
        intro: 'Reach us by phone, WhatsApp, email or in person.',
        showPhone: true,
        showEmail: true,
        showWhatsapp: true,
        showAddress: true,
      };
    case 'contact_form':
      return {
        ...form,
        purpose:
          industry === 'schools_education'
            ? 'admission'
            : industry === 'retail_fashion'
              ? 'product'
              : 'contact',
      };
    case 'map_hours':
      return {
        heading: 'Opening hours',
        hours: kit.hours,
        note: 'Add clear directions or a nearby landmark so first-time visitors find you easily.',
      };
    case 'social_links':
      return {
        heading: 'Follow our updates',
        links: [
          { platform: 'instagram', url: 'https://www.instagram.com/' },
          { platform: 'facebook', url: 'https://www.facebook.com/' },
        ],
      };
    case 'item_grid':
      return { heading: 'Explore our range', source: { kind: 'all' }, limit: 12, showPrices: true };
    case 'item_list':
      return { heading: 'Explore our range', source: { kind: 'all' }, limit: 12, showPrices: true };
    case 'featured_items':
      return {
        heading: 'Featured highlights',
        intro: 'Popular picks ready to enquire about or reserve directly.',
        limit: 4,
        showPrices: true,
      };
    case 'category_tabs':
      return {
        heading: 'Browse by category',
        intro: 'Jump straight to a category and tap any item to ask about sizes or availability.',
        showPrices: true,
        itemsPerCategory: 8,
      };
    case 'price_list':
      return { heading: 'Price guide', source: { kind: 'all' }, limit: 24, showPrices: true };
    case 'collection_showcase':
      return {
        heading: 'Shop by collection',
        intro: 'Curated edits designed to mix, layer and wear across seasons.',
        collections: list(c.collections, 'collections').map((x) => ({
          title: x.title,
          description: x.description,
          image: mediaRef(x.mediaKey, `${x.title} collection`),
          cta: button('Browse collection', page('products')),
        })),
      };
    case 'lookbook':
      return {
        heading: 'Season lookbook',
        intro: 'Styled pairings and textures from our latest rail.',
        looks: kit.galleryMedia.map((g) => ({
          image: mediaRef(g.key, g.alt),
          caption: g.caption.trim(),
        })),
      };
    case 'whatsapp_order_cta':
      return {
        headline: 'Order or check sizes on WhatsApp',
        body: 'Message us the piece you love — our team confirms availability, sizing and delivery right away.',
        buttonLabel: 'Chat on WhatsApp',
        messageTemplate: 'Hello, I would like to ask about an item',
      };
    case 'menu':
      return {
        heading: 'Our menu',
        intro: 'Freshly prepared dishes and house drinks.',
        showPrices: true,
        note: 'Let our team know about any allergies or spice preferences when ordering.',
      };
    case 'specials':
      return {
        heading: 'From the chef’s board',
        intro: 'Rotating pairings and sharing platters prepared fresh.',
        items: list(c.specials, 'specials').map((x) => ({
          ...x,
          priceText: '[price]',
          availableText: 'Add serving days',
        })),
      };
    case 'reservation_form':
      return {
        ...form,
        heading: 'Reserve your table',
        intro: 'Tell us your preferred date, time and number of guests.',
        submitLabel: 'Request reservation',
      };
    case 'property_grid':
      return {
        heading: 'Available properties',
        intro: 'Inspect verified homes, plots and commercial spaces.',
        source: { kind: 'all' },
        limit: 12,
        showPrices: true,
      };
    case 'property_detail':
      return { itemSlug: 'four-bedroom-detached-house', showEnquiry: true };
    case 'agent_card':
      return {
        heading: 'Speak directly with an advisor',
        intro: 'Dedicated sales and lettings specialists ready to arrange viewings.',
        agents: list(c.people, 'people').map((x) => ({
          name: x.name,
          role: x.role,
          bio: x.bio,
          image: mediaRef(x.mediaKey, `${x.name}, ${x.role}`),
        })),
        showContact: true,
      };
    case 'property_enquiry_form':
      return {
        ...form,
        heading: 'Arrange a viewing or enquiry',
        intro: 'Let us know which property or location you are interested in.',
        submitLabel: 'Request viewing',
      };
    case 'service_list':
      return {
        heading: 'Core practice areas',
        intro: 'Structured support tailored to your organisation’s priorities.',
        items: list(c.services, 'services').map((x) => ({
          ...x,
          cta: button('Discuss this service', page('contact')),
        })),
      };
    case 'team_profiles':
      return {
        heading: 'Leadership & advisors',
        intro: 'Experienced practitioners accountable for every engagement.',
        members: list(c.people, 'people').map((x) => ({
          name: x.name,
          role: x.role,
          bio: x.bio,
          image: mediaRef(x.mediaKey, `${x.name}, ${x.role}`),
        })),
      };
    case 'credentials':
      return {
        heading: 'Qualifications & memberships',
        items: list(c.credentials, 'credentials').map((x) => ({ ...x, year: 'Year' })),
      };
    case 'portfolio':
      return {
        heading: 'Selected engagements',
        intro: 'Examples of problems solved and deliverables completed.',
        items: list(c.portfolio, 'portfolio').map((x) => ({
          title: x.title,
          description: x.description,
          image: mediaRef(x.mediaKey, x.title),
          outcome: 'Documented client deliverable',
        })),
      };
    case 'consultation_form':
      return {
        ...form,
        heading: 'Book an initial consultation',
        intro: 'Outline your situation briefly and we will propose convenient times.',
        submitLabel: 'Request consultation',
      };
    case 'programmes':
      return {
        heading: 'Academic stages & programmes',
        intro: 'Age-appropriate learning pathways from early years through secondary.',
        items: list(c.programmes, 'programmes').map((x) => ({
          ...x,
          duration: 'Full academic session',
          cta: button('Enquire for entry', page('contact')),
        })),
      };
    case 'admissions_steps':
      return {
        heading: 'How admission works',
        intro: 'A clear, supportive four-step process for prospective families.',
        steps: list(c.steps, 'steps'),
        cta: button('Begin your enquiry', page('contact')),
      };
    case 'facilities':
      return {
        heading: 'Campus & learning facilities',
        intro: 'Purpose-built spaces for study, discovery and sport.',
        items: list(c.facilities, 'facilities').map((x) => ({
          title: x.title,
          body: x.body,
          image: mediaRef(x.mediaKey, x.title),
        })),
      };
    case 'staff_directory':
      return {
        heading: 'School leadership & faculty',
        members: list(c.people, 'people').map((x) => ({
          name: x.name,
          role: x.role,
          bio: x.bio,
          image: mediaRef(x.mediaKey, `${x.name}, ${x.role}`),
        })),
      };
    case 'application_cta':
      return {
        headline: kit.banner.headline,
        body: kit.banner.body,
        deadlineText: 'Current intake — add closing date',
        cta: kit.banner.cta,
      };
    case 'calendar_notices':
      return { heading: 'Term calendar & notices', items: list(c.notices, 'notices') };
    case 'room_list':
      return {
        heading: 'Rooms & suites',
        intro: 'Choose the space that fits your trip and send your dates for direct confirmation.',
        limit: 12,
        showPrices: true,
      };
    case 'amenities':
      return {
        heading: 'Included with your stay',
        intro: 'Every detail arranged for rest, work and peace of mind.',
        items: list(c.amenities, 'amenities'),
      };
    case 'offers':
      return {
        heading: 'Stay packages & group offers',
        items: list(c.offers, 'offers').map((x) => ({
          ...x,
          validText: 'Add valid dates',
          cta: button('Enquire now', page('contact')),
        })),
      };
    case 'booking_enquiry_form':
      return {
        ...form,
        heading: 'Direct booking enquiry',
        intro: 'Enter your check-in date, nights and room preference — we reply promptly.',
        submitLabel: 'Check room availability',
      };
    case 'landing_hero':
      return {
        headline: kit.landing.headline,
        subheadline: kit.landing.sub,
        image: mediaRef(kit.heroMedia, `${kit.name} featured offer`),
        cta: button(kit.landing.cta, { kind: 'form' }),
      };
    case 'offer_details':
      return {
        heading: 'What is included',
        body: kit.landing.body,
        highlights: kit.landing.highlights,
        validText: kit.landing.valid,
      };
    case 'benefits':
      return { heading: 'Why book directly with us', items: kit.landing.benefits };
    case 'landing_cta':
      return {
        headline: kit.landing.headline,
        body: kit.landing.sub,
        cta: button(kit.landing.cta, { kind: 'form' }),
      };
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
      slug: item.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, ''),
      summary: item.summary,
      description: undefined,
      priceText: '[price]',
      availability: 'available',
      attributes: item.attributes ?? {},
      image: mediaRef(item.mediaKey, `${item.name} — ${kit.name}`),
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
    sections: p.sections.map((s) => ({
      type: s.type,
      required: s.required,
      content: sectionContent(s.type, kit, industry),
    })),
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
