// App-lock PIN. Stored as a salted SHA-256 hash in the settings table.
import * as Crypto from 'expo-crypto';

const SALT = 'dinvahi-pin-v1';

export async function hashPin(pin: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${SALT}:${pin}`);
}

export async function verifyPin(pin: string, storedHash: string): Promise<boolean> {
  if (!storedHash) return false;
  const hash = await hashPin(pin);
  return hash === storedHash;
}
