import type { FeatureDefinitionInput, FeatureGrantInput, ProductInput } from '@eds/domain-pricing';

// SEED DATA — development and initial setup only (docs/08 section 10).
// Everything here is entered through the same catalogue service an administrator
// uses, and every price passes the full draft, submit, approve, publish workflow.
// After initial setup, products and prices are managed in EDS Admin, never here.

export const INDUSTRIES = [
  { key: 'retail_fashion', name: 'Retail and Fashion' },
  { key: 'restaurants_food', name: 'Restaurants and Food' },
  { key: 'real_estate', name: 'Real Estate' },
  { key: 'professional_services', name: 'Professional Services' },
  { key: 'schools_education', name: 'Schools and Education' },
  { key: 'hotels_hospitality', name: 'Hotels and Hospitality' },
] as const;

/** Initial feature definitions (docs/13 section 2). Defaults apply before any purchase. */
export const FEATURES: FeatureDefinitionInput[] = [
  { key: 'max_pages', kind: 'limit', description: 'Standard website pages', defaultQuantity: 0 },
  { key: 'max_landing_pages', kind: 'limit', description: 'Marketing landing pages', defaultQuantity: 0 },
  { key: 'max_catalog_items', kind: 'limit', description: 'Products or services in the catalogue', defaultQuantity: 0 },
  { key: 'max_media_storage_mb', kind: 'limit', description: 'Media storage in megabytes', defaultQuantity: 0 },
  { key: 'staff_accounts', kind: 'limit', description: 'Team member seats', defaultQuantity: 1 },
  { key: 'business_email', kind: 'quantity', description: 'Business email mailboxes', defaultQuantity: 0 },
  { key: 'enquiry_export', kind: 'boolean', description: 'Export enquiries', defaultBool: false },
  { key: 'enquiry_management_plus', kind: 'boolean', description: 'Enquiry tags, notes and assignment', defaultBool: false },
  { key: 'advanced_enquiry_forms', kind: 'boolean', description: 'Custom enquiry forms', defaultBool: false },
  { key: 'payment_gateway', kind: 'boolean', description: 'Online payments on the business website', defaultBool: false },
  { key: 'online_ordering', kind: 'boolean', description: 'Online ordering', defaultBool: false },
  { key: 'booking', kind: 'boolean', description: 'Booking and appointments', defaultBool: false },
  { key: 'seo_enhanced', kind: 'boolean', description: 'Enhanced SEO controls', defaultBool: false },
  { key: 'advanced_analytics', kind: 'boolean', description: 'Advanced analytics', defaultBool: false },
  { key: 'hosting_active', kind: 'boolean', description: 'Website hosting is active', defaultBool: false },
  { key: 'domain_managed', kind: 'boolean', description: 'Domain is registered and managed by EDS', defaultBool: false },
];

export interface SeedProduct {
  product: ProductInput;
  grants: FeatureGrantInput[];
  includes?: { sku: string; quantity: number; notes: string }[];
  /** Initial price version. Omitted for products whose price is still a business decision. */
  price?: {
    currency: string;
    pricingModel: 'flat';
    amountMinor: number;
    billingInterval: 'one_time';
    notes: string;
  };
}

export const CORE_PACKAGE_SKU = 'EDS-LAUNCH-PACKAGE';

export const PRODUCTS: SeedProduct[] = [
  {
    // Included in the core package. Sold separately once EDS sets renewal prices (docs/20).
    product: {
      sku: 'HOSTING-ANNUAL',
      name: 'Website hosting (12 months)',
      category: 'hosting',
      status: 'draft',
      isRecurringCapable: true,
    },
    grants: [{ featureKey: 'hosting_active', boolValue: true, durationMonths: 12 }],
  },
  {
    product: {
      sku: 'DOMAIN-REGISTRATION-STANDARD',
      name: 'Domain registration, eligible extension (12 months)',
      category: 'domain_registration',
      status: 'draft',
      isRecurringCapable: true,
    },
    grants: [{ featureKey: 'domain_managed', boolValue: true, durationMonths: 12 }],
  },
  {
    product: {
      sku: CORE_PACKAGE_SKU,
      name: 'EDS Business Launch Package',
      description:
        'A professionally designed five-page business website with a marketing landing page, ' +
        'one year of eligible domain registration and hosting, and the Website Manager.',
      category: 'core_package',
      status: 'active',
      isAdvertised: true,
      maxQuantity: 1,
    },
    grants: [
      { featureKey: 'max_pages', grantMode: 'set', quantity: 5 },
      { featureKey: 'max_landing_pages', grantMode: 'set', quantity: 1 },
      { featureKey: 'enquiry_export', boolValue: true },
      { featureKey: 'hosting_active', boolValue: true, durationMonths: 12 },
      { featureKey: 'domain_managed', boolValue: true, durationMonths: 12 },
    ],
    includes: [
      { sku: 'HOSTING-ANNUAL', quantity: 1, notes: 'First year included' },
      { sku: 'DOMAIN-REGISTRATION-STANDARD', quantity: 1, notes: 'First year included, eligible extensions' },
    ],
    price: {
      currency: 'NGN',
      pricingModel: 'flat',
      // Initial commercial baseline from the project brief: NGN 47,500 (in kobo).
      amountMinor: 4_750_000,
      billingInterval: 'one_time',
      notes: 'Initial commercial baseline (seed). Manage future changes in EDS Admin.',
    },
  },
];
