"use client";

import { useState } from "react";

export function TopHeader() {
  const [isDarkToggleOn, setIsDarkToggleOn] = useState(true);

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#00355f] bg-[#003d73] px-6 py-4 shadow-sm">
      <div>
        <p className="text-lg font-semibold text-white">Access Governance Console</p>
        <p className="text-xs text-blue-100">Enterprise Role Access As A Service</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setIsDarkToggleOn((value) => !value)}
          className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm text-[#003d73] shadow-sm transition hover:bg-blue-50"
          aria-label="Dark mode toggle (UI only)"
        >
          {isDarkToggleOn ? "Dark" : "Light"}
        </button>

        <div
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ff9f52] bg-[#ff7a00] text-xs font-semibold text-white shadow-sm"
          aria-label="Avatar placeholder"
          title="Avatar placeholder"
        >
          AG
        </div>
      </div>
    </header>
  );
}
