"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/enterprise/Card";
import { PageContainer } from "@/components/enterprise/PageContainer";
import { RiskBadge } from "@/components/enterprise/RiskBadge";
import { Table } from "@/components/enterprise/Table";

type PendingApproval = {
  id: string;
  user: string;
  dept: string;
  risk_level: string;
  requested_roles: string[];
  created_at: string;
};

export default function ApprovalsPage() {
  const [rows, setRows] = useState<PendingApproval[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadPending() {
      try {
        const response = await fetch("/api/approvals/pending", { cache: "no-store" });
        const payload = (await response.json()) as
          | { pending: PendingApproval[] }
          | { error?: string };
        if (!response.ok) {
          throw new Error("error" in payload ? payload.error ?? "Failed to load approvals." : "Failed to load approvals.");
        }
        if (!cancelled) {
          setRows(payload.pending);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load approvals.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    loadPending();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <PageContainer
      title="Approvals"
      subtitle="Pending requests requiring reviewer decision."
    >
      <Card title="Pending Requests">
        {error ? (
          <ErrorBanner message={error} />
        ) : (
          <Table headers={["ID", "User", "Dept", "Risk", "Requested Roles", "Date", "Review"]}>
            {isLoading ? (
              <LoadingRows columnCount={7} rowCount={6} />
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                  No pending approvals.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="text-slate-700">
                  <td className="px-4 py-3 font-mono text-xs">{row.id}</td>
                  <td className="px-4 py-3 text-sm font-medium">{row.user}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">{row.dept}</td>
                  <td className="px-4 py-3">
                    <RiskBadge risk={row.risk_level} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {row.requested_roles.slice(0, 3).join(", ")}
                    {row.requested_roles.length > 3 ? "..." : ""}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/approvals/${encodeURIComponent(row.id)}`}
                      className="inline-flex rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </Table>
        )}
      </Card>
    </PageContainer>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
      {message}
    </div>
  );
}

function LoadingRows({ columnCount, rowCount }: { columnCount: number; rowCount: number }) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, index) => (
        <tr key={`loading-${index}`}>
          {Array.from({ length: columnCount }).map((__, col) => (
            <td key={`loading-${index}-${col}`} className="px-4 py-3">
              <div className="h-4 animate-pulse rounded bg-slate-200" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
