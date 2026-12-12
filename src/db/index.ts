// Single app-wide database handle. Offline first: this never touches the network.
import * as SQLite from 'expo-sqlite';
import { migrate } from './schema';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('dinvahi.db');
  await migrate(db);
  return db;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open();
  }
  return dbPromise;
}

/** Opens the database, runs migrations and seeds default settings. Safe to call twice. */
export async function initDatabase(): Promise<void> {
  await getDb();
}

/** Runs `fn` inside a transaction. Rolls back automatically if `fn` throws. */
export async function withTransaction<T>(
  fn: (db: SQLite.SQLiteDatabase) => Promise<T>,
): Promise<T> {
  const db = await getDb();
  let result!: T;
  await db.withTransactionAsync(async () => {
    result = await fn(db);
  });
  return result;
}

/** Developer helper: wipe all business data but keep the schema. */
export async function resetDatabase(): Promise<void> {
  const db = await getDb();
  await db.execAsync('DELETE FROM deliveries; DELETE FROM payments; DELETE FROM customers;');
}
