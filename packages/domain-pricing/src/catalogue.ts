import { z } from 'zod';
import { toMinor, type Sql } from '@eds/db';
import { PRICING_MODELS, validateTiers, type PriceTier, type PricingModel } from './calculate.ts';

// Catalogue and price-version service. Every function takes a transaction opened
// with withActor, so the database's RLS, role and four-eyes rules apply to the
// real caller. This is the only write path for products and prices; the admin
// interface and the seed script both use it.

export const PRODUCT_CATEGORIES = [
  'core_package', 'premium_theme', 'additional_page', 'additional_landing_page',
  'payment_integration', 'booking_system', 'online_ordering', 'catalogue_enhancement',
  'business_email', 'hosting', 'domain_registration', 'domain_renewal',
  'maintenance', 'professional_service', 'integration', 'future_product',
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const BILLING_INTERVALS = ['one_time', 'monthly', 'quarterly', 'biannual', 'annual'] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export type PriceStatus =
  | 'draft' | 'pending_approval' | 'approved' | 'published' | 'superseded' | 'archived';

const minorUnits = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

export const featureDefinitionInput = z.object({
  key: z.string().regex(/^[a-z][a-z0-9_]*(:[a-z0-9_-]+)?$/),
  kind: z.enum(['boolean', 'limit', 'quantity']),
  description: z.string().min(3),
  defaultBool: z.boolean().nullable().default(null),
  defaultQuantity: z.number().int().nonnegative().nullable().default(null),
});
export type FeatureDefinitionInput = z.input<typeof featureDefinitionInput>;

export const productInput = z.object({
  sku: z.string().regex(/^[A-Z0-9][A-Z0-9_-]{2,63}$/),
  name: z.string().min(2).max(120),
  description: z.string().max(2000).nullable().default(null),
  category: z.enum(PRODUCT_CATEGORIES),
  status: z.enum(['draft', 'active', 'inactive', 'archived']).default('draft'),
  isAddon: z.boolean().default(false),
  /** Publicly listed on the EDS website. Never true for add-ons (database check). */
  isAdvertised: z.boolean().default(false),
  isRecurringCapable: z.boolean().default(false),
  minQuantity: z.number().int().nonnegative().default(1),
  maxQuantity: z.number().int().positive().nullable().default(null),
  unitLabel: z.string().max(40).nullable().default(null),
});
export type ProductInput = z.input<typeof productInput>;

export const featureGrantInput = z.object({
  featureKey: z.string(),
  grantMode: z.enum(['set', 'add']).default('set'),
  boolValue: z.boolean().nullable().default(null),
  quantity: z.number().int().nonnegative().nullable().default(null),
  durationMonths: z.number().int().positive().nullable().default(null),
});
export type FeatureGrantInput = z.input<typeof featureGrantInput>;

const tierInput = z.object({ upTo: z.number().int().positive().nullable(), unitAmountMinor: minorUnits });

export const priceDraftInput = z
  .object({
    productId: z.uuid(),
    currency: z.string().regex(/^[A-Z]{3}$/),
    pricingModel: z.enum(PRICING_MODELS),
    amountMinor: minorUnits,
    tiers: z.array(tierInput).nullable().default(null),
    billingInterval: z.enum(BILLING_INTERVALS),
    renewalAmountMinor: minorUnits.nullable().default(null),
    isPromotional: z.boolean().default(false),
    effectiveFrom: z.date(),
    effectiveTo: z.date().nullable().default(null),
    notes: z.string().max(1000).nullable().default(null),
  })
  .superRefine((value, ctx) => {
    const needsTiers = value.pricingModel === 'tiered' || value.pricingModel === 'volume';
    if (needsTiers !== (value.tiers !== null)) {
      ctx.addIssue({ code: 'custom', message: 'Tiers are required exactly for tiered and volume prices' });
    }
    if (value.tiers) {
      try {
        validateTiers(value.tiers);
      } catch (error) {
        ctx.addIssue({ code: 'custom', message: (error as Error).message });
      }
    }
    if (value.effectiveTo && value.effectiveTo <= value.effectiveFrom) {
      ctx.addIssue({ code: 'custom', message: 'effectiveTo must be after effectiveFrom' });
    }
  });
export type PriceDraftInput = z.input<typeof priceDraftInput>;

export interface PriceRecord {
  id: string;
  productId: string;
  currency: string;
  pricingModel: PricingModel;
  amountMinor: number;
  tiers: PriceTier[] | null;
  billingInterval: BillingInterval;
  renewalAmountMinor: number | null;
  isPromotional: boolean;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  version: number;
  status: PriceStatus;
}

interface PriceRow {
  id: string;
  product_id: string;
  currency: string;
  pricing_model: PricingModel;
  amount_minor: unknown;
  tiers: PriceTier[] | null;
  billing_interval: BillingInterval;
  renewal_amount_minor: unknown;
  is_promotional: boolean;
  effective_from: Date | string;
  effective_to: Date | string | null;
  version: number;
  status: PriceStatus;
}

const PRICE_COLUMNS = `id, product_id, currency, pricing_model, amount_minor, tiers, billing_interval,
  renewal_amount_minor, is_promotional, effective_from, effective_to, version, status`;

function toPriceRecord(row: PriceRow): PriceRecord {
  return {
    id: row.id,
    productId: row.product_id,
    currency: row.currency,
    pricingModel: row.pricing_model,
    amountMinor: toMinor(row.amount_minor),
    tiers: row.tiers,
    billingInterval: row.billing_interval,
    renewalAmountMinor: row.renewal_amount_minor == null ? null : toMinor(row.renewal_amount_minor),
    isPromotional: row.is_promotional,
    effectiveFrom: new Date(row.effective_from),
    effectiveTo: row.effective_to == null ? null : new Date(row.effective_to),
    version: row.version,
    status: row.status,
  };
}

export async function upsertFeatureDefinition(tx: Sql, input: FeatureDefinitionInput): Promise<void> {
  const f = featureDefinitionInput.parse(input);
  await tx.query(
    `insert into public.feature_definitions (key, kind, description, default_bool, default_quantity)
     values ($1, $2, $3, $4, $5)
     on conflict (key) do update set kind = excluded.kind, description = excluded.description,
       default_bool = excluded.default_bool, default_quantity = excluded.default_quantity`,
    [f.key, f.kind, f.description, f.defaultBool, f.defaultQuantity],
  );
}

export async function findProductBySku(tx: Sql, sku: string): Promise<{ id: string } | null> {
  const { rows } = await tx.query<{ id: string }>(
    'select id from public.commercial_products where sku = $1',
    [sku],
  );
  return rows[0] ?? null;
}

export async function createProduct(tx: Sql, input: ProductInput): Promise<{ id: string }> {
  const p = productInput.parse(input);
  const { rows } = await tx.query<{ id: string }>(
    `insert into public.commercial_products
       (sku, name, description, category, status, is_addon, is_advertised, is_recurring_capable,
        min_quantity, max_quantity, unit_label, created_by, updated_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, auth.uid(), auth.uid())
     returning id`,
    [
      p.sku, p.name, p.description, p.category, p.status, p.isAddon, p.isAdvertised,
      p.isRecurringCapable, p.minQuantity, p.maxQuantity, p.unitLabel,
    ],
  );
  return rows[0]!;
}

/**
 * Marks a product as the publicly advertised offer, or removes it from the public list.
 * Admin staff only (database policy); every change is audited. Add-ons cannot be
 * advertised. A product also needs to be active with a published price to appear.
 */
export async function setProductAdvertised(tx: Sql, productId: string, advertised: boolean): Promise<void> {
  const { rows } = await tx.query(
    `update public.commercial_products set is_advertised = $2, updated_by = auth.uid()
      where id = $1 returning id`,
    [productId, advertised],
  );
  if (!rows[0]) throw new Error(`Product ${productId} was not found or is not visible to this actor`);
}

export async function setProductFeatureGrants(
  tx: Sql,
  productId: string,
  grants: readonly FeatureGrantInput[],
): Promise<void> {
  const parsed = grants.map((g) => featureGrantInput.parse(g));
  await tx.query('delete from public.product_feature_grants where product_id = $1', [productId]);
  for (const g of parsed) {
    await tx.query(
      `insert into public.product_feature_grants
         (product_id, feature_key, grant_mode, bool_value, quantity, duration_months)
       values ($1, $2, $3, $4, $5, $6)`,
      [productId, g.featureKey, g.grantMode, g.boolValue, g.quantity, g.durationMonths],
    );
  }
}

export async function addIncludedItem(
  tx: Sql,
  productId: string,
  includedProductId: string,
  quantity = 1,
  notes: string | null = null,
): Promise<void> {
  await tx.query(
    `insert into public.product_included_items (product_id, included_product_id, quantity, notes)
     values ($1, $2, $3, $4)
     on conflict (product_id, included_product_id) do update set quantity = excluded.quantity, notes = excluded.notes`,
    [productId, includedProductId, quantity, notes],
  );
}

/** Creates the next version of a price line as a draft. */
export async function createPriceDraft(tx: Sql, input: PriceDraftInput): Promise<PriceRecord> {
  const p = priceDraftInput.parse(input);
  const { rows } = await tx.query<PriceRow>(
    `insert into public.price_records
       (product_id, currency, pricing_model, amount_minor, tiers, billing_interval,
        renewal_amount_minor, is_promotional, effective_from, effective_to, notes, version)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
       (select coalesce(max(version), 0) + 1 from public.price_records
         where product_id = $1 and currency = $2 and billing_interval = $6))
     returning ${PRICE_COLUMNS}`,
    [
      p.productId, p.currency, p.pricingModel, p.amountMinor,
      p.tiers === null ? null : JSON.stringify(p.tiers), p.billingInterval,
      p.renewalAmountMinor, p.isPromotional, p.effectiveFrom.toISOString(),
      p.effectiveTo?.toISOString() ?? null, p.notes,
    ],
  );
  return toPriceRecord(rows[0]!);
}

async function transition(tx: Sql, id: string, from: PriceStatus, to: PriceStatus): Promise<PriceRecord> {
  const { rows } = await tx.query<PriceRow>(
    `update public.price_records set status = $3 where id = $1 and status = $2 returning ${PRICE_COLUMNS}`,
    [id, from, to],
  );
  if (!rows[0]) {
    throw new Error(`Price record ${id} is not ${from} or is not visible to this actor`);
  }
  return toPriceRecord(rows[0]);
}

export const submitPriceForApproval = (tx: Sql, id: string) =>
  transition(tx, id, 'draft', 'pending_approval');
export const withdrawPrice = (tx: Sql, id: string) => transition(tx, id, 'pending_approval', 'draft');
export const approvePrice = (tx: Sql, id: string) => transition(tx, id, 'pending_approval', 'approved');

/** Publishes an approved price, superseding the current standard price atomically. */
export async function publishPrice(tx: Sql, id: string): Promise<void> {
  await tx.query('select private.publish_price_record($1)', [id]);
}

/**
 * The price that applies to a product line at a moment, with promotions taking
 * precedence. Service role only; used by quoting and checkout on the server.
 * Returns null when the product cannot be bought in that currency and interval.
 */
export async function resolvePrice(
  tx: Sql,
  productId: string,
  currency: string,
  interval: BillingInterval,
  at: Date = new Date(),
): Promise<PriceRecord | null> {
  const { rows } = await tx.query<PriceRow>(
    `select ${PRICE_COLUMNS} from private.resolve_price($1, $2, $3, $4) where id is not null`,
    [productId, currency, interval, at.toISOString()],
  );
  return rows[0] ? toPriceRecord(rows[0]) : null;
}

export interface PublicPrice {
  productId: string;
  sku: string;
  name: string;
  description: string | null;
  category: ProductCategory;
  isAddon: boolean;
  unitLabel: string | null;
  currency: string;
  pricingModel: PricingModel;
  amountMinor: number;
  tiers: PriceTier[] | null;
  billingInterval: BillingInterval;
  renewalAmountMinor: number | null;
  isPromotional: boolean;
  priceValidUntil: Date | null;
}

/**
 * Currently effective prices of the advertised offer only (ADR-0009). Add-ons and any
 * product not marked as advertised are never returned. Safe for any actor, including
 * anonymous visitors.
 */
export async function listPublicPrices(
  tx: Sql,
  filter: { sku?: string; currency?: string } = {},
): Promise<PublicPrice[]> {
  const { rows } = await tx.query<Record<string, unknown>>(
    `select * from public.public_price_list
      where ($1::text is null or sku = $1) and ($2::text is null or currency = $2)
      order by category, sku, billing_interval`,
    [filter.sku ?? null, filter.currency ?? null],
  );
  return rows.map((r) => ({
    productId: r.product_id as string,
    sku: r.sku as string,
    name: r.name as string,
    description: (r.description as string | null) ?? null,
    category: r.category as ProductCategory,
    isAddon: r.is_addon as boolean,
    unitLabel: (r.unit_label as string | null) ?? null,
    currency: r.currency as string,
    pricingModel: r.pricing_model as PricingModel,
    amountMinor: toMinor(r.amount_minor),
    tiers: (r.tiers as PriceTier[] | null) ?? null,
    billingInterval: r.billing_interval as BillingInterval,
    renewalAmountMinor: r.renewal_amount_minor == null ? null : toMinor(r.renewal_amount_minor),
    isPromotional: r.is_promotional as boolean,
    priceValidUntil: r.price_valid_until == null ? null : new Date(r.price_valid_until as string),
  }));
}
