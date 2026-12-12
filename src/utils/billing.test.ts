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

  it('rounds once at the end, not per delivery', () => {
    // 250 ml at Rs 61.50 = 1537.5 paise per day.
    const days = Array.from({ length: 3 }, () => ({ qty_ml: 250, rate_per_litre_paise: 6150 }));
    const bill = calculateMonthlyBill(days, []);
    expect(bill.totalPaise).toBe(4613); // 4612.5 rounded, not 3 x 1538
    expect(bill.totalMl).toBe(750);
  });

  it('returns a negative balance when the customer paid in advance', () => {
    const bill = calculateMonthlyBill([{ qty_ml: 1000, rate_per_litre_paise: 6000 }], [10000], -2000);
    expect(bill.balancePaise).toBe(-6000);
  });

  it('handles a month with no deliveries', () => {
    const bill = calculateMonthlyBill([], [5000], 2500);
    expect(bill.totalMl).toBe(0);
    expect(bill.totalPaise).toBe(0);
    expect(bill.balancePaise).toBe(-2500);
  });

  it('bills a full 31-day month', () => {
    const days = Array.from({ length: 31 }, () => ({ qty_ml: 1000, rate_per_litre_paise: 6000 }));
    expect(calculateMonthlyBill(days, []).totalPaise).toBe(186000);
  });
});

describe('helpers', () => {
  it('gets month range incl. leap year', () => {
    expect(monthRange(2024, 2).to).toBe('2024-02-29');
    expect(monthRange(2026, 2).to).toBe('2026-02-28');
    expect(monthRange(2026, 4).to).toBe('2026-04-30');
    expect(monthRange(2026, 12).to).toBe('2026-12-31');
    expect(monthRange(2027, 1).from).toBe('2027-01-01');
  });
  it('converts units without float drift', () => {
    expect(litresToMl('1.25')).toBe(1250);
    expect(rupeesToPaise('59.99')).toBe(5999);
  });
});
