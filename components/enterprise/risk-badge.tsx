type RiskBadgeProps = {
  band: "low" | "medium" | "high" | "critical";
};

const riskStyles: Record<RiskBadgeProps["band"], string> = {
  low: "bg-emerald-950 text-emerald-300 ring-emerald-700/60",
  medium: "bg-amber-950 text-amber-300 ring-amber-700/60",
  high: "bg-orange-950 text-orange-300 ring-orange-700/60",
  critical: "bg-rose-950 text-rose-300 ring-rose-700/60",
};

export function RiskBadge({ band }: RiskBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ${riskStyles[band]}`}
    >
      {band}
    </span>
  );
}
