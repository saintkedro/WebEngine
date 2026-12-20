import type { SectionType } from '@eds/content-model';
import * as catalogue from './sections-catalogue.tsx';
import * as core from './sections-core.tsx';
import * as forms from './sections-forms.tsx';
import * as lists from './sections-lists.tsx';
import type { SectionRenderer } from './types.ts';

/** The base renderer of every section type. A theme overrides any of them. */
export const BASE_RENDERERS = {
  // Core
  hero: core.Hero,
  rich_text: core.RichText,
  image_text: core.ImageText,
  feature_list: lists.FeatureList,
  gallery: core.GalleryRenderer,
  testimonials: core.Testimonials,
  faq: core.Faq,
  cta_banner: core.CtaBanner,
  contact_block: core.ContactBlock,
  contact_form: forms.ContactForm,
  map_hours: core.MapHours,
  social_links: core.SocialLinks,
  // Catalogue
  item_grid: catalogue.ItemGrid,
  item_list: catalogue.ItemList,
  featured_items: catalogue.FeaturedItems,
  category_tabs: catalogue.CategoryTabs,
  price_list: catalogue.PriceList,
  // Retail and Fashion
  collection_showcase: lists.CollectionShowcase,
  lookbook: core.Lookbook,
  whatsapp_order_cta: core.WhatsappOrderCta,
  // Restaurants and Food
  menu: catalogue.Menu,
  specials: lists.Specials,
  reservation_form: forms.ReservationForm,
  food_gallery: core.FoodGallery,
  // Real Estate
  property_grid: catalogue.PropertyGrid,
  property_detail: catalogue.PropertyDetail,
  agent_card: lists.AgentCard,
  property_enquiry_form: forms.PropertyEnquiryForm,
  // Professional Services
  service_list: lists.ServiceList,
  team_profiles: lists.TeamProfiles,
  credentials: lists.Credentials,
  portfolio: lists.Portfolio,
  consultation_form: forms.ConsultationForm,
  // Schools and Education
  programmes: lists.Programmes,
  admissions_steps: lists.AdmissionsSteps,
  facilities: lists.Facilities,
  staff_directory: lists.StaffDirectory,
  application_cta: core.ApplicationCta,
  calendar_notices: lists.CalendarNotices,
  // Hotels and Hospitality
  room_list: catalogue.RoomList,
  amenities: lists.Amenities,
  offers: lists.Offers,
  booking_enquiry_form: forms.BookingEnquiryForm,
  // Landing
  landing_hero: core.LandingHero,
  offer_details: core.OfferDetails,
  benefits: lists.Benefits,
  landing_cta: core.LandingCta,
  landing_form: forms.LandingForm,
} satisfies { [T in SectionType]: SectionRenderer<T> };
