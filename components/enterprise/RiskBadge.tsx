type Risk = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

type RiskBadgeProps = {
  risk: Risk | string;
};

const riskClass: Record<Risk, string> = {
  LOW: "bg-[#eaf3ff] text-[#0875e1] ring-[#c8def8]",
  MEDIUM: "bg-[#fff3e8] text-[#cc5f00] ring-[#ffd7b8]",
  HIGH: "bg-[#ffe9d9] text-[#a84d00] ring-[#ffc79f]",
  CRITICAL: "bg-[#fdebec] text-[#b42318] ring-[#f4c5c2]",
};

export function RiskBadge({ risk }: RiskBadgeProps) {
  const normalized = risk.toUpperCase() as Risk;
  const classes = riskClass[normalized] ?? riskClass.LOW;

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${classes}`}>
      {normalized}
    </span>
  );
}
