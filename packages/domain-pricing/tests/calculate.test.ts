import { describe, expect, it } from 'vitest';
import { calculateLineSubtotal, PricingError, validateTiers, type PriceTier } from '../src/calculate.ts';

// Amounts are arbitrary test values in minor units, not commercial prices.

const tiers: PriceTier[] = [
  { upTo: 10, unitAmountMinor: 100 },
  { upTo: 50, unitAmountMinor: 80 },
  { upTo: null, unitAmountMinor: 50 },
];

describe('calculateLineSubtotal', () => {
  it('flat prices ignore quantity', () => {
    expect(calculateLineSubtotal({ pricingModel: 'flat', amountMinor: 700 }, 3)).toBe(700);
  });

  it('per-unit prices multiply by quantity', () => {
    expect(calculateLineSubtotal({ pricingModel: 'per_unit', amountMinor: 250 }, 4)).toBe(1000);
  });

  it.each([
    [1, 100],
    [10, 1000],
    [11, 1080],
    [50, 1000 + 40 * 80],
    [51, 1000 + 40 * 80 + 50],
  ])('tiered: quantity %i costs %i', (quantity, expected) => {
    expect(calculateLineSubtotal({ pricingModel: 'tiered', amountMinor: 0, tiers }, quantity)).toBe(expected);
  });

  it.each([
    [10, 10 * 100],
    [11, 11 * 80],
    [50, 50 * 80],
    [51, 51 * 50],
  ])('volume: quantity %i costs %i', (quantity, expected) => {
    expect(calculateLineSubtotal({ pricingModel: 'volume', amountMinor: 0, tiers }, quantity)).toBe(expected);
  });

  it('enforces quantity limits', () => {
    const price = { pricingModel: 'per_unit' as const, amountMinor: 1 };
    expect(() => calculateLineSubtotal(price, 0)).toThrow(PricingError);
    expect(() => calculateLineSubtotal(price, 1.5)).toThrow(PricingError);
    expect(() => calculateLineSubtotal(price, 1, { minQuantity: 2, maxQuantity: null })).toThrow(/minimum/);
    expect(() => calculateLineSubtotal(price, 6, { minQuantity: 1, maxQuantity: 5 })).toThrow(/maximum/);
  });

  it('refuses to quote usage-based prices upfront', () => {
    expect(() => calculateLineSubtotal({ pricingModel: 'usage_based', amountMinor: 1 }, 1)).toThrow(
      /arrears/,
    );
  });

  it('rejects malformed tiers', () => {
    expect(() => validateTiers([])).toThrow(PricingError);
    expect(() => validateTiers([{ upTo: 10, unitAmountMinor: 1 }])).toThrow(/open-ended/);
    expect(() =>
      validateTiers([
        { upTo: 10, unitAmountMinor: 1 },
        { upTo: 5, unitAmountMinor: 1 },
        { upTo: null, unitAmountMinor: 1 },
      ]),
    ).toThrow(/ascending/);
  });

  it('tiered totals never decrease as quantity grows, and are never negative', () => {
    let previous = 0;
    for (let quantity = 1; quantity <= 200; quantity++) {
      const total = calculateLineSubtotal({ pricingModel: 'tiered', amountMinor: 0, tiers }, quantity);
      expect(Number.isSafeInteger(total)).toBe(true);
      expect(total).toBeGreaterThanOrEqual(previous);
      previous = total;
    }
  });

  it('detects arithmetic overflow', () => {
    expect(() =>
      calculateLineSubtotal({ pricingModel: 'per_unit', amountMinor: Number.MAX_SAFE_INTEGER }, 2),
    ).toThrow(/safe integer/);
  });
});
