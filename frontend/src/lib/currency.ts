import { strings } from "../strings";

const persianNumberFormat = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 0,
});

export function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] ?? digit);
}

export function formatNumber(value: number): string {
  return persianNumberFormat.format(value);
}

export function formatToman(value: number, includeSuffix = true): string {
  const amount = formatNumber(Math.max(0, Math.round(value)));
  return includeSuffix ? `${amount} ${strings.toman}` : amount;
}
