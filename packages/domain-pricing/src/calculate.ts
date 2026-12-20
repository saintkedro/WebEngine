import { assertMinorUnits } from './money.ts';

export const PRICING_MODELS = ['flat', 'per_unit', 'tiered', 'volume', 'usage_based'] as const;
export type PricingModel = (typeof PRICING_MODELS)[number];

export interface PriceTier {
  /** Inclusive upper bound of the band; null for the open-ended last band. */
  upTo: number | null;
  unitAmountMinor: number;
}

export interface PriceDefinition {
  pricingModel: PricingModel;
  amountMinor: number;
  tiers?: readonly PriceTier[] | null;
}

export interface QuantityLimits {
  minQuantity: number;
  maxQuantity: number | null;
}

export class PricingError extends Error {
  override name = 'PricingError';
}

/** Tiers must ascend strictly and end with exactly one open-ended band. */
export function validateTiers(tiers: readonly PriceTier[]): void {
  if (tiers.length === 0) {
    throw new PricingError('Tiered and volume prices need at least one tier');
  }
  let previous = 0;
  tiers.forEach((tier, index) => {
    assertMinorUnits(tier.unitAmountMinor);
    const last = index === tiers.length - 1;
    if (last !== (tier.upTo === null)) {
      throw new PricingError('Only the last tier may be open-ended, and it must be');
    }
    if (tier.upTo !== null) {
      if (!Number.isSafeInteger(tier.upTo) || tier.upTo <= previous) {
        throw new PricingError('Tier bounds must be ascending positive integers');
      }
      previous = tier.upTo;
    }
  });
}

export function validateQuantity(quantity: number, limits?: QuantityLimits): void {
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new PricingError(`Quantity must be a positive integer: ${quantity}`);
  }
  if (limits) {
    if (quantity < limits.minQuantity) {
      throw new PricingError(`Quantity ${quantity} is below the minimum of ${limits.minQuantity}`);
    }
    if (limits.maxQuantity !== null && quantity > limits.maxQuantity) {
      throw new PricingError(`Quantity ${quantity} exceeds the maximum of ${limits.maxQuantity}`);
    }
  }
}

function checked(amount: number): number {
  if (!Number.isSafeInteger(amount)) {
    throw new PricingError('Calculated amount exceeds the safe integer range');
  }
  return amount;
}

/**
 * Line subtotal in minor units for a quantity under a price definition (docs/08 4.3).
 * Pure and deterministic: integer arithmetic only.
 */
export function calculateLineSubtotal(
  price: PriceDefinition,
  quantity: number,
  limits?: QuantityLimits,
): number {
  validateQuantity(quantity, limits);
  assertMinorUnits(price.amountMinor);

  switch (price.pricingModel) {
    case 'flat':
      return price.amountMinor;
    case 'per_unit':
      return checked(price.amountMinor * quantity);
    case 'tiered': {
      const tiers = price.tiers ?? [];
      validateTiers(tiers);
      let remaining = quantity;
      let lowerBound = 0;
      let total = 0;
      for (const tier of tiers) {
        const bandSize = tier.upTo === null ? remaining : Math.min(remaining, tier.upTo - lowerBound);
        total += bandSize * tier.unitAmountMinor;
        remaining -= bandSize;
        if (remaining === 0) break;
        lowerBound = tier.upTo ?? lowerBound;
      }
      return checked(total);
    }
    case 'volume': {
      const tiers = price.tiers ?? [];
      validateTiers(tiers);
      const band = tiers.find((tier) => tier.upTo === null || quantity <= tier.upTo)!;
      return checked(band.unitAmountMinor * quantity);
    }
    case 'usage_based':
      throw new PricingError('Usage-based prices are billed in arrears and cannot be quoted upfront');
  }
}
