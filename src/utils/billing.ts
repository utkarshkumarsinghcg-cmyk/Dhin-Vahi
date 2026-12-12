// Pure billing logic (no database, easy to test).
// Money = integer paise, quantity = integer millilitres.

export interface BillDelivery {
  qty_ml: number;
  rate_per_litre_paise: number;
}

export interface MonthlyBill {
  totalMl: number;
  totalPaise: number;
  paidPaise: number;
  balancePaise: number; // positive = customer owes vendor
}

/** Amount for one delivery in paise (unrounded, to avoid per-day rounding drift). */
function rawAmount(d: BillDelivery): number {
  return d.qty_ml * d.rate_per_litre_paise; // paise * ml, divide by 1000 later
}

export function calculateMonthlyBill(
  deliveries: BillDelivery[],
  paymentsPaise: number[],
  previousBalancePaise = 0,
): MonthlyBill {
  const totalMl = deliveries.reduce((s, d) => s + d.qty_ml, 0);
  const totalPaise = Math.round(deliveries.reduce((s, d) => s + rawAmount(d), 0) / 1000);
  const paidPaise = paymentsPaise.reduce((s, p) => s + p, 0);
  return {
    totalMl,
    totalPaise,
    paidPaise,
    balancePaise: previousBalancePaise + totalPaise - paidPaise,
  };
}

export const paiseToRupees = (paise: number): string => (paise / 100).toFixed(2);
export const rupeesToPaise = (rupees: string | number): number =>
  Math.round(Number(rupees) * 100);
export const mlToLitres = (ml: number): string => (ml / 1000).toFixed(2).replace(/\.?0+$/, '');
export const litresToMl = (litres: string | number): number =>
  Math.round(Number(litres) * 1000);

/** First and last date ('YYYY-MM-DD') of a month. month is 1-12. */
export function monthRange(year: number, month: number): { from: string; to: string } {
  const pad = (n: number) => String(n).padStart(2, '0');
  const last = new Date(year, month, 0).getDate();
  return { from: `${year}-${pad(month)}-01`, to: `${year}-${pad(month)}-${pad(last)}` };
}
