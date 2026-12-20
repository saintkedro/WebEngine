import { describe, expect, it } from 'vitest';
import { addMoney, formatMoney, money, multiplyMoney, MoneyError, sumMoney } from '../src/money.ts';

describe('Money', () => {
  it('accepts only non-negative integer minor units and ISO currency codes', () => {
    expect(() => money(1.5, 'NGN')).toThrow(MoneyError);
    expect(() => money(-1, 'NGN')).toThrow(MoneyError);
    expect(() => money(Number.MAX_SAFE_INTEGER + 1, 'NGN')).toThrow(MoneyError);
    expect(() => money(100, 'naira')).toThrow(MoneyError);
    expect(money(100, 'NGN')).toEqual({ amountMinor: 100, currency: 'NGN' });
  });

  it('never mixes currencies', () => {
    expect(() => addMoney(money(1, 'NGN'), money(1, 'USD'))).toThrow(/Currency mismatch/);
  });

  it('adds, sums and multiplies exactly', () => {
    expect(addMoney(money(10, 'NGN'), money(5, 'NGN')).amountMinor).toBe(15);
    expect(sumMoney([money(1, 'NGN'), money(2, 'NGN'), money(3, 'NGN')], 'NGN').amountMinor).toBe(6);
    expect(multiplyMoney(money(333, 'NGN'), 3).amountMinor).toBe(999);
    expect(() => multiplyMoney(money(1, 'NGN'), 0.5)).toThrow(MoneyError);
  });

  it('formats whole amounts without decimals and fractional amounts with them', () => {
    expect(formatMoney(money(123_400, 'NGN'))).toMatch(/1,234$/);
    expect(formatMoney(money(123_456, 'NGN'))).toMatch(/1,234\.56$/);
    expect(formatMoney(money(5, 'USD'), 'en-US')).toBe('$0.05');
  });
});
