// Printable bill (HTML -> PDF through expo-print). Pure function so it is easy to test.
import type { TFunction } from 'i18next';
import { formatRupees } from './format';
import { mlToLitres } from './billing';
import { monthLabel, formatDate } from './dates';

type ShiftLabel = 'morning' | 'evening' | 'both';

export interface BillDocumentDelivery {
  date: string;
  shift: ShiftLabel;
  qty_ml: number;
  rate_per_litre_paise: number;
}

function shiftLabel(t: TFunction, shift: ShiftLabel): string {
  if (shift === 'morning') return t('shift.morning');
  if (shift === 'evening') return t('shift.evening');
  return t('shift.both');
}

export interface BillDocumentInput {
  customerName: string;
  customerPhone?: string | null;
  vendorName?: string;
  year: number;
  month: number;
  deliveries: BillDocumentDelivery[];
  totalMl: number;
  totalPaise: number;
  paidPaise: number;
  balancePaise: number;
  previousBalancePaise?: number;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function buildBillHtml(t: TFunction, input: BillDocumentInput): string {
  const rows = input.deliveries
    .filter((d) => d.qty_ml > 0)
    .map((d) => {
      const amount = Math.round((d.qty_ml * d.rate_per_litre_paise) / 1000);
      return `<tr>
        <td>${escapeHtml(formatDate(d.date))}</td>
        <td>${escapeHtml(shiftLabel(t, d.shift))}</td>
        <td class="num">${escapeHtml(mlToLitres(d.qty_ml))}</td>
        <td class="num">${escapeHtml(formatRupees(d.rate_per_litre_paise))}</td>
        <td class="num">${escapeHtml(formatRupees(amount))}</td>
      </tr>`;
    })
    .join('');

  const previous =
    input.previousBalancePaise && input.previousBalancePaise !== 0
      ? `<div class="summary-row"><span>${escapeHtml(t('bill.previousBalance'))}</span><span>${escapeHtml(
          formatRupees(input.previousBalancePaise),
        )}</span></div>`
      : '';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, 'Noto Sans', Roboto, sans-serif; color: #1F2933; margin: 0; padding: 28px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0F766E; padding-bottom: 14px; }
    .brand { font-size: 22px; font-weight: 800; color: #0F766E; letter-spacing: 0.5px; }
    .brand small { display: block; font-size: 11px; font-weight: 500; color: #6B7A86; letter-spacing: 0; margin-top: 3px; }
    .period { text-align: right; font-size: 13px; color: #52606D; }
    .period strong { display: block; font-size: 16px; color: #1F2933; margin-bottom: 2px; }
    .customer { margin: 18px 0 8px; }
    .customer h2 { margin: 0; font-size: 18px; }
    .customer p { margin: 3px 0 0; font-size: 12px; color: #6B7A86; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 12px; }
    th { text-align: left; background: #E6F4F1; color: #0F766E; padding: 8px 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px; }
    td { padding: 7px 6px; border-bottom: 1px solid #EDF0F2; }
    .num { text-align: right; }
    .summary { margin-top: 18px; margin-left: auto; width: 62%; }
    .summary-row { display: flex; justify-content: space-between; font-size: 13px; padding: 5px 0; color: #3E4C59; }
    .summary-row.total { border-top: 1px solid #CBD2D9; margin-top: 4px; padding-top: 8px; font-weight: 700; color: #1F2933; }
    .summary-row.due { background: #0F766E; color: #FFFFFF; padding: 10px; border-radius: 8px; margin-top: 8px; font-weight: 800; font-size: 15px; }
    .footer { margin-top: 28px; font-size: 10px; color: #9AA5B1; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">${escapeHtml(input.vendorName?.trim() || t('appName'))}<small>${escapeHtml(t('bill.title'))}</small></div>
    <div class="period">
      <strong>${escapeHtml(monthLabel(t, input.year, input.month))}</strong>
      ${escapeHtml(t('bill.daysDelivered'))}: ${input.deliveries.filter((d) => d.qty_ml > 0).length}
    </div>
  </div>

  <div class="customer">
    <h2>${escapeHtml(input.customerName)}</h2>
    ${input.customerPhone ? `<p>${escapeHtml(input.customerPhone)}</p>` : ''}
  </div>

  <table>
    <thead>
      <tr>
        <th>${escapeHtml(t('bill.date'))}</th>
        <th>${escapeHtml(t('customers.shift'))}</th>
        <th class="num">${escapeHtml(t('common.litre'))}</th>
        <th class="num">${escapeHtml(t('bill.rate'))}</th>
        <th class="num">${escapeHtml(t('bill.amount'))}</th>
      </tr>
    </thead>
    <tbody>${rows || `<tr><td colspan="5">${escapeHtml(t('bill.noDeliveries'))}</td></tr>`}</tbody>
  </table>

  <div class="summary">
    <div class="summary-row"><span>${escapeHtml(t('bill.totalLitres'))}</span><span>${escapeHtml(
      mlToLitres(input.totalMl),
    )}</span></div>
    <div class="summary-row"><span>${escapeHtml(t('bill.total'))}</span><span>${escapeHtml(
      formatRupees(input.totalPaise),
    )}</span></div>
    ${previous}
    <div class="summary-row"><span>${escapeHtml(t('bill.paid'))}</span><span>${escapeHtml(
      formatRupees(input.paidPaise),
    )}</span></div>
    <div class="summary-row due"><span>${escapeHtml(t('bill.balance'))}</span><span>${escapeHtml(
      formatRupees(input.balancePaise),
    )}</span></div>
  </div>

  <div class="footer">${escapeHtml(t('bill.pdfFooter'))}</div>
</body>
</html>`;
}
