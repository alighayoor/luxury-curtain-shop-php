import { formatNumber } from "../../lib/currency";

export interface PersianNumberProps {
  value: number;
  className?: string;
}

export function PersianNumber({ value, className }: PersianNumberProps) {
  return <span className={className}>{formatNumber(value)}</span>;
}
