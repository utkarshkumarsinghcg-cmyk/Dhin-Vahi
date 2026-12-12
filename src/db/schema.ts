// SQLite schema for Dinvahi.
// Money = integer paise. Quantity = integer millilitres. Dates = 'YYYY-MM-DD'.
import type * as SQLite from 'expo-sqlite';

export const SCHEMA_VERSION = 1;

export const CREATE_TABLES = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT,
  default_qty_ml INTEGER NOT NULL DEFAULT 1000,
  rate_per_litre_paise INTEGER NOT NULL DEFAULT 0,
  shift TEXT NOT NULL DEFAULT 'both' CHECK (shift IN ('morning','evening','both')),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  date TEXT NOT NULL,
  shift TEXT NOT NULL CHECK (shift IN ('morning','evening')),
  qty_ml INTEGER NOT NULL,
  rate_per_litre_paise INTEGER NOT NULL, -- snapshot so old bills never change
  UNIQUE (customer_id, date, shift),
  CHECK (qty_ml >= 0)
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  date TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
  note TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_deliveries_customer_date ON deliveries (customer_id, date);
CREATE INDEX IF NOT EXISTS idx_deliveries_date ON deliveries (date);
CREATE INDEX IF NOT EXISTS idx_payments_customer_date ON payments (customer_id, date);
`;

/** Defaults for keys that must exist on a fresh install. */
export const DEFAULT_SETTINGS: Record<string, string> = {
  language: 'gu',
  onboarded: '0',
  vendor_name: '',
  pin_enabled: '0',
  pin_hash: '',
  reminder_enabled: '0',
  reminder_hour: '6',
  default_qty_ml: '1000',
  default_rate_paise: '6000',
};

export type Shift = 'morning' | 'evening';
export type ShiftChoice = Shift | 'both';

export interface Customer {
  id: number;
  name: string;
  phone: string | null;
  default_qty_ml: number;
  rate_per_litre_paise: number;
  shift: ShiftChoice;
  active: number;
  created_at: string;
}

export interface Delivery {
  id: number;
  customer_id: number;
  date: string;
  shift: Shift;
  qty_ml: number;
  rate_per_litre_paise: number;
}

export interface Payment {
  id: number;
  customer_id: number;
  date: string;
  amount_paise: number;
  note: string | null;
}

/** Run table creation and any future migrations, tracking PRAGMA user_version. */
export async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  if (version < 1) {
    await db.execAsync(CREATE_TABLES);
    version = 1;
  }

  // Future migrations go here, one `if (version < N)` block each, then set version = N.

  const inserts = Object.entries(DEFAULT_SETTINGS)
    .map(([key, value]) => `INSERT OR IGNORE INTO settings (key, value) VALUES ('${key}', '${value}');`)
    .join('\n');
  await db.execAsync(inserts);

  await db.execAsync(`PRAGMA user_version = ${Math.max(version, SCHEMA_VERSION)};`);
}
