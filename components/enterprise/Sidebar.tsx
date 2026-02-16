"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const modules = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Create Request", href: "/create" },
  { label: "Approvals", href: "/approvals" },
  { label: "Audit", href: "/audit" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-r border-[#00355f] bg-[#003d73] px-4 py-6 shadow-sm">
      <div className="rounded-xl border border-[#1d5c92] bg-[#0c4c83] px-3 py-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-100">
          Modules
        </p>
      </div>
      <nav className="mt-4 space-y-1">
        {modules.map((module) => {
          const isActive = pathname === module.href;
          return (
            <Link
              key={module.href}
              href={module.href}
              className={[
                "block rounded-xl border px-3 py-2 text-sm font-medium transition",
                isActive
                  ? "border-[#1a86ef] bg-[#0875e1] text-white shadow-sm"
                  : "border-transparent text-blue-100 hover:border-[#1d5c92] hover:bg-[#0c4c83] hover:text-white",
              ].join(" ")}
            >
              {module.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
