import { z } from 'zod';
import { imageRef, slugSchema, text, optionalText } from './common.ts';

// The business catalogue as the renderer sees it (docs/04 `catalog_items`). The
// tables arrive with the Website Manager in Phase 3; the model is fixed here so
// themes and sample content can already use it.

export const CATALOG_ITEM_TYPES = [
  'product',
  'service',
  'menu_item',
  'property',
  'room',
  'programme',
  'team_member',
] as const;
export type CatalogItemType = (typeof CATALOG_ITEM_TYPES)[number];

export const catalogCategory = z.object({
  key: slugSchema.min(1),
  name: text(80),
});
export type CatalogCategory = z.infer<typeof catalogCategory>;

export const catalogItem = z.object({
  id: z.guid(),
  type: z.enum(CATALOG_ITEM_TYPES),
  categoryKey: slugSchema.min(1).optional(),
  name: text(120),
  slug: slugSchema.min(1),
  summary: optionalText(300),
  description: optionalText(2000),
  /** What visitors see as the price. The business writes it, for example "From 5,000" or "On request". */
  priceText: optionalText(60),
  availability: z.enum(['available', 'unavailable', 'by_request']).default('available'),
  attributes: z
    .record(z.string().max(40), z.union([z.string().max(120), z.number(), z.boolean()]))
    .default({}),
  image: imageRef.optional(),
  featured: z.boolean().default(false),
});
export type CatalogItem = z.infer<typeof catalogItem>;

export interface Catalogue {
  categories: CatalogCategory[];
  items: CatalogItem[];
}

export const EMPTY_CATALOGUE: Catalogue = { categories: [], items: [] };
