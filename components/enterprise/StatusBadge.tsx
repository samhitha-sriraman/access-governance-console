type Status = "PENDING" | "APPROVED" | "DENIED" | "REJECTED" | "OPEN";

type StatusBadgeProps = {
  status: Status | string;
};

const statusClass: Record<Status, string> = {
  PENDING: "bg-[#fff3e8] text-[#cc5f00] ring-[#ffd7b8]",
  APPROVED: "bg-[#eaf3ff] text-[#0875e1] ring-[#c8def8]",
  DENIED: "bg-[#fdebec] text-[#b42318] ring-[#f4c5c2]",
  REJECTED: "bg-[#fdebec] text-[#b42318] ring-[#f4c5c2]",
  OPEN: "bg-[#eef5fd] text-[#003d73] ring-[#d6e8fb]",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toUpperCase() === "DENIED" ? "REJECTED" : (status.toUpperCase() as Status);
  const classes = statusClass[normalized] ?? statusClass.OPEN;

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${classes}`}>
      {normalized}
    </span>
  );
}
