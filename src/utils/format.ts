// Indian number formatting: 1,23,456.50 (lakh/crore grouping).
// Written by hand so it works on every Android device regardless of Intl support.
export function formatRupees(paise: number, showSymbol = true): string {
  const negative = paise < 0;
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const pais = abs % 100;

  let s = String(rupees);
  if (s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    s = `${rest},${last3}`;
  }
  const decimals = pais === 0 ? '' : `.${String(pais).padStart(2, '0')}`;
  return `${negative ? '-' : ''}${showSymbol ? '₹' : ''}${s}${decimals}`;
}

/** Normalise an Indian phone number to E.164 (+91XXXXXXXXXX) for WhatsApp links. */
export function toIndianE164(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2)
    : digits.length === 11 && digits.startsWith('0') ? digits.slice(1)
    : digits;
  return /^[6-9]\d{9}$/.test(ten) ? `+91${ten}` : null;
}
