import { formatToman } from "../../lib/currency";

export interface PriceProps {
  value: number;
  className?: string;
  includeSuffix?: boolean;
}

export function Price({
  value,
  className,
  includeSuffix = true,
}: PriceProps) {
  return (
    <span className={className}>{formatToman(value, includeSuffix)}</span>
  );
}
