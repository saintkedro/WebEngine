/**
 * Money is always an integer number of minor units (kobo for NGN) plus an ISO 4217
 * currency code. There is no floating-point money anywhere in the platform, and no
 * currency conversion.
 */
export interface Money {
  readonly amountMinor: number;
  readonly currency: string;
}

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

export class MoneyError extends Error {
  override name = 'MoneyError';
}

export function assertCurrency(currency: string): void {
  if (!CURRENCY_PATTERN.test(currency)) {
    throw new MoneyError(`Invalid currency code: ${currency}`);
  }
}

export function assertMinorUnits(amountMinor: number): void {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0) {
    throw new MoneyError(`Amount must be a non-negative integer in minor units: ${amountMinor}`);
  }
}

export function money(amountMinor: number, currency: string): Money {
  assertMinorUnits(amountMinor);
  assertCurrency(currency);
  return Object.freeze({ amountMinor, currency });
}

function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new MoneyError(`Currency mismatch: ${a.currency} and ${b.currency}`);
  }
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.amountMinor + b.amountMinor, a.currency);
}

export function sumMoney(items: readonly Money[], currency: string): Money {
  return items.reduce((total, item) => addMoney(total, item), money(0, currency));
}

export function multiplyMoney(m: Money, quantity: number): Money {
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new MoneyError(`Quantity must be a non-negative integer: ${quantity}`);
  }
  return money(m.amountMinor * quantity, m.currency);
}

/** Number of minor units in one major unit, from the currency's ISO exponent. */
export function minorUnitExponent(currency: string): number {
  assertCurrency(currency);
  return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits ?? 2;
}

/**
 * Formats money for display. The only place amounts become text. Whole amounts are
 * shown without decimals; fractional amounts always show the full exponent.
 */
export function formatMoney(m: Money, locale = 'en-NG'): string {
  const exponent = minorUnitExponent(m.currency);
  const divisor = 10 ** exponent;
  const whole = m.amountMinor % divisor === 0;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: m.currency,
    minimumFractionDigits: whole ? 0 : exponent,
    maximumFractionDigits: exponent,
  }).format(m.amountMinor / divisor);
}
