import { Coins } from "lucide-react";

export function GoldPill({
  amount,
  prefix = "",
  label = "Gold",
}: {
  amount: number;
  prefix?: string;
  label?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-coin-100 px-3 py-1 font-display text-lg font-bold text-coin-700">
      <Coins size={16} className="text-coin-400" aria-hidden />
      {prefix}
      {amount.toLocaleString("en-US")}
      <span className="text-xs font-semibold opacity-75">{label}</span>
    </span>
  );
}
