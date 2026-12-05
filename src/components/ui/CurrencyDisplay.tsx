import { formatCurrency } from "../../utils/formatCurrency.ts";

export default function CurrencyDisplay({ amount, signed = false, className = "" }: { amount: number; signed?: boolean; className?: string }) {
  const prefix = signed && amount > 0 ? "+" : "";
  return <span className={`currency-display ${className}`}>{prefix}{formatCurrency(amount)}</span>;
}
