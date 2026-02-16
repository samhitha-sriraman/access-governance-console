type KpiCardProps = {
  label: string;
  value: string | number;
  tone?: "default" | "good" | "warn" | "critical";
};

const toneStyles: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  default: "text-slate-100",
  good: "text-emerald-300",
  warn: "text-amber-300",
  critical: "text-rose-300",
};

export function KpiCard({ label, value, tone = "default" }: KpiCardProps) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className={`mt-2 text-3xl font-semibold ${toneStyles[tone]}`}>{value}</p>
    </article>
  );
}
