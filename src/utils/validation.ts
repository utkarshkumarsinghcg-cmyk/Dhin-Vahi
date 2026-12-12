// Input validation. Returns an i18n key on failure, null when valid.
import { toIndianE164 } from './format';

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return 'errors.nameRequired';
  if (trimmed.length > 80) return 'errors.nameTooLong';
  return null;
}

/** Phone is optional. A non-empty value must look like a valid Indian mobile. */
export function validatePhone(phone: string): string | null {
  const trimmed = phone.trim();
  if (trimmed.length === 0) return null;
  return toIndianE164(trimmed) ? null : 'errors.phoneInvalid';
}

/** "1.25" litres -> 1250 ml. Null when not a positive, 50ml-granular number. */
export function parseQuantityMl(input: string): number | null {
  const litres = Number(input.replace(',', '.').trim());
  if (!Number.isFinite(litres) || litres <= 0) return null;
  const ml = Math.round(litres * 1000);
  if (ml % 50 !== 0) return null; // vendors buy in 50ml steps; avoids odd typing
  return ml;
}

/** "62.50" rupees -> 6250 paise. Null when not a positive number. */
export function parseRatePaise(input: string): number | null {
  const rupees = Number(input.replace(',', '.').trim());
  if (!Number.isFinite(rupees) || rupees <= 0) return null;
  const paise = Math.round(rupees * 100);
  return paise > 0 ? paise : null;
}

/** Payment amounts must be positive too. */
export function parseAmountPaise(input: string): number | null {
  const rupees = Number(input.replace(',', '.').trim());
  if (!Number.isFinite(rupees) || rupees <= 0) return null;
  return Math.round(rupees * 100);
}

export function validatePin(pin: string): string | null {
  return /^\d{4}$/.test(pin.trim()) ? null : 'errors.pinInvalid';
}
