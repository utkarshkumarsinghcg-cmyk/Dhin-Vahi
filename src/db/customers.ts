// Customer queries. Soft delete only: history must never disappear.
import { getDb } from './index';
import type { Customer, ShiftChoice } from './schema';

export interface CustomerInput {
  name: string;
  phone: string | null;
  default_qty_ml: number;
  rate_per_litre_paise: number;
  shift: ShiftChoice;
}

export async function listCustomers(options: {
  search?: string;
  includeInactive?: boolean;
} = {}): Promise<Customer[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (!options.includeInactive) where.push('active = 1');
  if (options.search?.trim()) {
    where.push('name LIKE ?');
    params.push(`%${options.search.trim()}%`);
  }

  const sql = `SELECT * FROM customers
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY active DESC, name COLLATE NOCASE ASC`;
  return db.getAllAsync<Customer>(sql, params);
}

export async function getCustomer(id: number): Promise<Customer | null> {
  const db = await getDb();
  return db.getFirstAsync<Customer>('SELECT * FROM customers WHERE id = ?', [id]);
}

export async function createCustomer(input: CustomerInput): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO customers (name, phone, default_qty_ml, rate_per_litre_paise, shift)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.name.trim(),
      input.phone?.trim() || null,
      input.default_qty_ml,
      input.rate_per_litre_paise,
      input.shift,
    ],
  );
  return result.lastInsertRowId;
}

export async function updateCustomer(id: number, input: CustomerInput): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE customers
     SET name = ?, phone = ?, default_qty_ml = ?, rate_per_litre_paise = ?, shift = ?
     WHERE id = ?`,
    [
      input.name.trim(),
      input.phone?.trim() || null,
      input.default_qty_ml,
      input.rate_per_litre_paise,
      input.shift,
      id,
    ],
  );
}

/** Deleting a customer only deactivates them so old bills stay readable. */
export async function setCustomerActive(id: number, active: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE customers SET active = ? WHERE id = ?', [active ? 1 : 0, id]);
}

export async function countActiveCustomers(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM customers WHERE active = 1',
  );
  return row?.count ?? 0;
}
