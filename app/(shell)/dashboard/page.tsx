"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/enterprise/Card";
import { PageContainer } from "@/components/enterprise/PageContainer";
import { RiskBadge } from "@/components/enterprise/RiskBadge";
import { StatusBadge } from "@/components/enterprise/StatusBadge";
import { Table } from "@/components/enterprise/Table";

type DashboardSummaryResponse = {
  metrics: {
    requests_last_30_days: number;
    high_risk_last_30_days: number;
    pending_approvals: number;
    approval_rate_last_30_days: number;
  };
  risk_distribution: Array<{
    risk_level: string;
    count: number;
  }>;
  recent_requests: Array<{
    id: string;
    user_name: string;
    dept: string;
    risk_level: string;
    status: string;
    created_at: string;
  }>;
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSummary() {
      try {
        const response = await fetch("/api/dashboard/summary", { cache: "no-store" });
        if (!response.ok) throw new Error(`Failed to load dashboard summary (${response.status})`);
        const payload = (await response.json()) as DashboardSummaryResponse;
        if (!cancelled) {
          setData(payload);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard summary.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadSummary();
    return () => {
      cancelled = true;
    };
  }, []);

  const riskTotal = useMemo(() => {
    if (!data) return 0;
    return data.risk_distribution.reduce((sum, item) => sum + item.count, 0);
  }, [data]);

  return (
    <PageContainer
      title="Dashboard"
      subtitle="Role access requests and risk posture for the last 30 days."
    >
      <section className="grid gap-4 md:grid-cols-4">
        <Card title="Requests (last 30 days)">
          <p className="text-3xl font-semibold text-slate-900">
            {isLoading ? "..." : data?.metrics.requests_last_30_days ?? 0}
          </p>
        </Card>
        <Card title="High Risk (last 30 days)">
          <p className="text-3xl font-semibold text-rose-700">
            {isLoading ? "..." : data?.metrics.high_risk_last_30_days ?? 0}
          </p>
        </Card>
        <Card title="Pending Approvals">
          <p className="text-3xl font-semibold text-amber-700">
            {isLoading ? "..." : data?.metrics.pending_approvals ?? 0}
          </p>
        </Card>
        <Card title="Approval Rate (last 30 days)">
          <p className="text-3xl font-semibold text-emerald-700">
            {isLoading ? "..." : `${(data?.metrics.approval_rate_last_30_days ?? 0).toFixed(1)}%`}
          </p>
        </Card>
      </section>

      <Card title="Risk Distribution" subtitle="Last 30 days">
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading risk distribution...</p>
        ) : (
          <div className="space-y-3">
            {(data?.risk_distribution ?? []).map((row) => {
              const percentage = riskTotal > 0 ? Math.round((row.count / riskTotal) * 100) : 0;
              return (
                <div key={row.risk_level} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{row.risk_level}</span>
                    <span className="text-slate-500">
                      {row.count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-slate-700 transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card title="Recent Requests" subtitle="Latest 10 submissions">
        {error ? (
          <p className="text-sm text-rose-600">{error}</p>
        ) : (
          <Table headers={["Request ID", "User", "Dept", "Risk", "Status", "Date", "View"]}>
            {(data?.recent_requests ?? []).map((request) => (
              <tr key={request.id}>
                <td className="px-4 py-3 font-mono text-xs">{request.id}</td>
                <td className="px-4 py-3 text-sm font-medium text-slate-700">{request.user_name}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{request.dept}</td>
                <td className="px-4 py-3">
                  <RiskBadge risk={request.risk_level} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={request.status} />
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {new Date(request.created_at).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/approvals?request_id=${encodeURIComponent(request.id)}`}
                    className="inline-flex rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </PageContainer>
  );
}
