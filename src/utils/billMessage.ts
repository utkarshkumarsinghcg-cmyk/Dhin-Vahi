// WhatsApp bill message. Pure function: pass i18next's `t` so the text follows
// the language chosen in Settings.
import type { TFunction } from 'i18next';
import { formatRupees } from './format';
import { mlToLitres } from './billing';
import { monthLabel } from './dates';

export interface BillMessageInput {
  customerName: string;
  vendorName?: string;
  year: number;
  month: number;
  totalMl: number;
  totalPaise: number;
  paidPaise: number;
  balancePaise: number;
  /** Only set when the whole month used one rate (rate can change mid-month). */
  ratePerLitrePaise?: number;
}

export function buildBillMessage(t: TFunction, input: BillMessageInput): string {
  const lines = [
    t('bill.messageGreeting', { name: input.customerName }),
    '',
    `*${t('bill.title')} — ${monthLabel(t, input.year, input.month)}*`,
    `${t('bill.totalLitres')}: ${mlToLitres(input.totalMl)} ${t('common.litre')}`,
  ];

  if (input.ratePerLitrePaise) {
    lines.push(
      `${t('bill.rate')}: ${formatRupees(input.ratePerLitrePaise)} ${t('customers.perLitre')}`,
    );
  }

  lines.push(
    `${t('bill.total')}: ${formatRupees(input.totalPaise)}`,
    `${t('bill.paid')}: ${formatRupees(input.paidPaise)}`,
    `${t('bill.balance')}: ${formatRupees(input.balancePaise)}`,
  );

  if (input.vendorName?.trim()) {
    lines.push('', t('bill.messageThanks'), `— ${input.vendorName.trim()}`);
  } else {
    lines.push('', t('bill.messageThanks'));
  }

  return lines.join('\n');
}

/** URL-encode the message for a wa.me link (newlines become %0A). */
export function whatsappUrl(phoneE164: string | null, message: string): string {
  const text = encodeURIComponent(message);
  if (!phoneE164) return `https://wa.me/?text=${text}`;
  return `https://wa.me/${phoneE164.replace(/\D/g, '')}?text=${text}`;
}
