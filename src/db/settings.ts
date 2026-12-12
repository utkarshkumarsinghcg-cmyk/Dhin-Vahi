// Key/value settings stored locally (language, PIN, defaults, reminder).
import { getDb } from './index';

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
}

export async function setSettings(entries: Record<string, string>): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const [key, value] of Object.entries(entries)) {
      await db.runAsync(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, value],
      );
    }
  });
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const result: Record<string, string> = {};
  for (const row of rows) result[row.key] = row.value;
  return result;
}

export const SETTING_KEYS = {
  language: 'language',
  onboarded: 'onboarded',
  vendorName: 'vendor_name',
  pinEnabled: 'pin_enabled',
  pinHash: 'pin_hash',
  reminderEnabled: 'reminder_enabled',
  reminderHour: 'reminder_hour',
  defaultQtyMl: 'default_qty_ml',
  defaultRatePaise: 'default_rate_paise',
} as const;
