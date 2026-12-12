// Delivery queries. One row per (customer, date, shift); re-saving updates that row.
import { getDb, withTransaction } from './index';
import type { Delivery, Shift } from './schema';

export interface DeliveryInput {
  customer_id: number;
  date: string;
  shift: Shift;
  qty_ml: number;
  rate_per_litre_paise: number;
}

export async function listDeliveriesForDate(date: string, shift: Shift): Promise<Delivery[]> {
  const db = await getDb();
  return db.getAllAsync<Delivery>(
    'SELECT * FROM deliveries WHERE date = ? AND shift = ? ORDER BY customer_id',
    [date, shift],
  );
}

export async function listDeliveriesForCustomer(
  customerId: number,
  from: string,
  to: string,
): Promise<Delivery[]> {
  const db = await getDb();
  return db.getAllAsync<Delivery>(
    `SELECT * FROM deliveries
     WHERE customer_id = ? AND date BETWEEN ? AND ?
     ORDER BY date ASC, shift ASC`,
    [customerId, from, to],
  );
}

/** True when this date+shift already has saved rows (so the screen can pre-fill). */
export async function isShiftSaved(date: string, shift: Shift): Promise<boolean> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM deliveries WHERE date = ? AND shift = ?',
    [date, shift],
  );
  return (row?.count ?? 0) > 0;
}

/**
 * Saves a whole shift in one transaction. `INSERT ... ON CONFLICT` keeps the
 * UNIQUE(customer_id, date, shift) rule, so saving twice never duplicates rows.
 */
export async function saveDeliveries(rows: DeliveryInput[]): Promise<void> {
  if (rows.length === 0) return;
  await withTransaction(async (db) => {
    for (const row of rows) {
      await db.runAsync(
        `INSERT INTO deliveries (customer_id, date, shift, qty_ml, rate_per_litre_paise)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(customer_id, date, shift) DO UPDATE SET
           qty_ml = excluded.qty_ml,
           rate_per_litre_paise = excluded.rate_per_litre_paise`,
        [row.customer_id, row.date, row.shift, row.qty_ml, row.rate_per_litre_paise],
      );
    }
  });
}

export async function upsertDelivery(row: DeliveryInput): Promise<void> {
  await saveDeliveries([row]);
}

export async function deleteDelivery(
  customerId: number,
  date: string,
  shift: Shift,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'DELETE FROM deliveries WHERE customer_id = ? AND date = ? AND shift = ?',
    [customerId, date, shift],
  );
}

/** Total ml delivered in a date range, used on the home screen. */
export async function sumDeliveredMl(from: string, to: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(qty_ml) AS total FROM deliveries WHERE date BETWEEN ? AND ?',
    [from, to],
  );
  return row?.total ?? 0;
}
