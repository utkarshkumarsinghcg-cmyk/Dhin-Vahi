// Read-side reports: monthly bills, carry-forward balances, dashboard numbers.
// All money stays integer paise; amounts are derived from records, never stored.
import { getDb } from './index';
import { calculateMonthlyBill, monthRange, type MonthlyBill } from '@/utils/billing';
import type { Delivery, Payment } from './schema';
import { listDeliveriesForCustomer } from './deliveries';
import { listPaymentsForCustomer } from './payments';

export interface MonthlyBillResult {
  deliveries: Delivery[];
  payments: Payment[];
  previousBalancePaise: number;
  bill: MonthlyBill;
  daysDelivered: number;
}

/** Sum of (qty_ml * rate) before a date, rounded once at the end like billing.ts. */
async function deliveredPaiseBefore(customerId: number, beforeDate: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ raw: number | null }>(
    `SELECT SUM(qty_ml * rate_per_litre_paise) AS raw
     FROM deliveries WHERE customer_id = ? AND date < ?`,
    [customerId, beforeDate],
  );
  return Math.round((row?.raw ?? 0) / 1000);
}

async function paidPaiseBefore(customerId: number, beforeDate: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(amount_paise) AS total FROM payments WHERE customer_id = ? AND date < ?',
    [customerId, beforeDate],
  );
  return row?.total ?? 0;
}

/** Full bill for one customer and one month (1-12), including other months' dues. */
export async function getMonthlyBill(
  customerId: number,
  year: number,
  month: number,
): Promise<MonthlyBillResult> {
  const { from, to } = monthRange(year, month);
  const [deliveries, payments, deliveredBefore, paidBefore] = await Promise.all([
    listDeliveriesForCustomer(customerId, from, to),
    listPaymentsForCustomer(customerId, from, to),
    deliveredPaiseBefore(customerId, from),
    paidPaiseBefore(customerId, from),
  ]);

  const previousBalancePaise = deliveredBefore - paidBefore;
  const bill = calculateMonthlyBill(
    deliveries,
    payments.map((p) => p.amount_paise),
    previousBalancePaise,
  );

  return {
    deliveries,
    payments,
    previousBalancePaise,
    bill,
    daysDelivered: deliveries.filter((d) => d.qty_ml > 0).length,
  };
}

/** Lifetime pending amount for one customer. Positive = customer owes the vendor. */
export async function getCustomerPendingPaise(customerId: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ raw: number | null; paid: number | null }>(
    `SELECT
       (SELECT SUM(qty_ml * rate_per_litre_paise) FROM deliveries WHERE customer_id = ?1) AS raw,
       (SELECT SUM(amount_paise) FROM payments WHERE customer_id = ?1) AS paid`,
    [customerId],
  );
  return Math.round((row?.raw ?? 0) / 1000) - (row?.paid ?? 0);
}

/** Pending paise for every customer in one query (used by the customers list). */
export async function listPendingByCustomer(): Promise<Map<number, number>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: number; raw: number | null; paid: number | null }>(
    `SELECT c.id,
            (SELECT SUM(d.qty_ml * d.rate_per_litre_paise) FROM deliveries d WHERE d.customer_id = c.id) AS raw,
            (SELECT SUM(p.amount_paise) FROM payments p WHERE p.customer_id = c.id) AS paid
     FROM customers c`,
  );
  const result = new Map<number, number>();
  for (const row of rows) {
    result.set(row.id, Math.round((row.raw ?? 0) / 1000) - (row.paid ?? 0));
  }
  return result;
}

export interface DashboardStats {
  totalCustomers: number;
  pendingPaise: number;
  todayMl: number;
  todayAmountPaise: number;
  morningSaved: boolean;
  eveningSaved: boolean;
}

/** Everything the Home screen needs, in a handful of cheap queries. */
export async function getDashboardStats(date: string): Promise<DashboardStats> {
  const db = await getDb();
  const [customers, totals, today, shifts] = await Promise.all([
    db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM customers WHERE active = 1',
    ),
    db.getFirstAsync<{ raw: number | null; paid: number | null }>(
      `SELECT
         (SELECT SUM(qty_ml * rate_per_litre_paise) FROM deliveries) AS raw,
         (SELECT SUM(amount_paise) FROM payments) AS paid`,
    ),
    db.getFirstAsync<{ ml: number | null; raw: number | null }>(
      `SELECT SUM(qty_ml) AS ml, SUM(qty_ml * rate_per_litre_paise) AS raw
       FROM deliveries WHERE date = ?`,
      [date],
    ),
    db.getAllAsync<{ shift: string }>(
      'SELECT DISTINCT shift FROM deliveries WHERE date = ?',
      [date],
    ),
  ]);

  const savedShifts = new Set(shifts.map((s) => s.shift));
  return {
    totalCustomers: customers?.count ?? 0,
    pendingPaise: Math.round((totals?.raw ?? 0) / 1000) - (totals?.paid ?? 0),
    todayMl: today?.ml ?? 0,
    todayAmountPaise: Math.round((today?.raw ?? 0) / 1000),
    morningSaved: savedShifts.has('morning'),
    eveningSaved: savedShifts.has('evening'),
  };
}

/** Daily-entry rows: active customers (filtered by shift) plus saved quantity if any. */
export interface EntryRow {
  id: number;
  name: string;
  phone: string | null;
  default_qty_ml: number;
  rate_per_litre_paise: number;
  shift: 'morning' | 'evening' | 'both';
  saved_qty_ml: number | null;
  saved_rate_per_litre_paise: number | null;
}

export async function getEntryRows(
  date: string,
  shift: 'morning' | 'evening',
): Promise<EntryRow[]> {
  const db = await getDb();
  return db.getAllAsync<EntryRow>(
    `SELECT c.id, c.name, c.phone, c.default_qty_ml, c.rate_per_litre_paise, c.shift,
            d.qty_ml AS saved_qty_ml, d.rate_per_litre_paise AS saved_rate_per_litre_paise
     FROM customers c
     LEFT JOIN deliveries d
       ON d.customer_id = c.id AND d.date = ? AND d.shift = ?
     WHERE c.active = 1 AND (c.shift = ? OR c.shift = 'both')
     ORDER BY c.name COLLATE NOCASE ASC`,
    [date, shift, shift],
  );
}
