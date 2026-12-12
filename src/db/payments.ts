// Payment queries. Payments reduce the running balance; they never edit deliveries.
import { getDb } from './index';
import type { Payment } from './schema';

export async function listPaymentsForCustomer(
  customerId: number,
  from: string,
  to: string,
): Promise<Payment[]> {
  const db = await getDb();
  return db.getAllAsync<Payment>(
    `SELECT * FROM payments
     WHERE customer_id = ? AND date BETWEEN ? AND ?
     ORDER BY date ASC, id ASC`,
    [customerId, from, to],
  );
}

export async function addPayment(input: {
  customer_id: number;
  date: string;
  amount_paise: number;
  note?: string | null;
}): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    'INSERT INTO payments (customer_id, date, amount_paise, note) VALUES (?, ?, ?, ?)',
    [input.customer_id, input.date, input.amount_paise, input.note?.trim() || null],
  );
  return result.lastInsertRowId;
}

export async function deletePayment(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM payments WHERE id = ?', [id]);
}

/** Lifetime paise received before `beforeDate` (used for carry-forward balances). */
export async function sumPaymentsBefore(customerId: number, beforeDate: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(amount_paise) AS total FROM payments WHERE customer_id = ? AND date < ?',
    [customerId, beforeDate],
  );
  return row?.total ?? 0;
}

export async function sumPayments(customerId: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(amount_paise) AS total FROM payments WHERE customer_id = ?',
    [customerId],
  );
  return row?.total ?? 0;
}
