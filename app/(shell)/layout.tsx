import type { Metadata } from "next";
import { Sidebar } from "@/components/enterprise/Sidebar";
import { TopHeader } from "@/components/enterprise/TopHeader";

export const metadata: Metadata = {
  title: "Access Governance Console",
};

export default function ShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[#f5f8fc] text-[#1f2937]">
      <div className="grid min-h-screen grid-cols-[240px_1fr]">
        <Sidebar />
        <div className="flex min-w-0 flex-col">
          <TopHeader />
          <main className="min-w-0 flex-1">{children}</main>
          <footer className="border-t border-[#dde5ef] bg-white/70 px-6 py-3 text-xs text-slate-500">
            <div className="flex items-center justify-between">
              <span>Version 0.1.0</span>
              <span className="text-slate-400">Powered by AI Risk Engine</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
