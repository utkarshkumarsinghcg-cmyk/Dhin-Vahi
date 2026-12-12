import { describe, it, expect } from '@jest/globals';
import { calculateMonthlyBill, monthRange, litresToMl, rupeesToPaise } from './billing';

describe('calculateMonthlyBill', () => {
  it('bills 30 days of 1 litre at Rs 60', () => {
    const days = Array.from({ length: 30 }, () => ({ qty_ml: 1000, rate_per_litre_paise: 6000 }));
    const bill = calculateMonthlyBill(days, []);
    expect(bill.totalMl).toBe(30000);
    expect(bill.totalPaise).toBe(180000);
    expect(bill.balancePaise).toBe(180000);
  });

  it('subtracts payments and adds previous balance', () => {
    const bill = calculateMonthlyBill([{ qty_ml: 500, rate_per_litre_paise: 6000 }], [1000], 2000);
    expect(bill.totalPaise).toBe(3000);
    expect(bill.balancePaise).toBe(4000);
  });

  it('handles rate change mid-month', () => {
    const bill = calculateMonthlyBill(
      [
        { qty_ml: 1000, rate_per_litre_paise: 6000 },
        { qty_ml: 1000, rate_per_litre_paise: 6200 },
      ],
      [],
    );
    expect(bill.totalPaise).toBe(12200);
  });
});

describe('helpers', () => {
  it('gets month range incl. leap year', () => {
    expect(monthRange(2024, 2).to).toBe('2024-02-29');
    expect(monthRange(2026, 12).to).toBe('2026-12-31');
  });
  it('converts units without float drift', () => {
    expect(litresToMl('1.25')).toBe(1250);
    expect(rupeesToPaise('59.99')).toBe(5999);
  });
});
