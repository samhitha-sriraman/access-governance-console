import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

type SummaryRow = {
  requests_last_30_days: number;
  high_risk_last_30_days: number;
  pending_approvals: number;
  approval_rate_last_30_days: number | null;
};

type RiskDistributionRow = {
  risk_level: string | null;
  count: number;
};

type RecentRequestRow = {
  id: string;
  user_name: string;
  dept: string;
  risk_level: string;
  status: string;
  created_at: string;
};

export async function GET() {
  const db = getDb();

  const summary = db
    .prepare(
      `
      SELECT
        SUM(CASE WHEN datetime(created_at) >= datetime('now', '-30 days') THEN 1 ELSE 0 END) AS requests_last_30_days,
        SUM(
          CASE
            WHEN datetime(created_at) >= datetime('now', '-30 days') AND risk_level = 'HIGH'
            THEN 1
            ELSE 0
          END
        ) AS high_risk_last_30_days,
        SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending_approvals,
        ROUND(
          100.0 * SUM(
            CASE
              WHEN datetime(created_at) >= datetime('now', '-30 days') AND status = 'APPROVED'
              THEN 1
              ELSE 0
            END
          ) / NULLIF(
            SUM(CASE WHEN datetime(created_at) >= datetime('now', '-30 days') THEN 1 ELSE 0 END),
            0
          ),
          1
        ) AS approval_rate_last_30_days
      FROM role_requests
      `
    )
    .get() as SummaryRow;

  const riskDistributionRows = db
    .prepare(
      `
      SELECT risk_level, COUNT(*) AS count
      FROM role_requests
      WHERE datetime(created_at) >= datetime('now', '-30 days')
      GROUP BY risk_level
      `
    )
    .all() as RiskDistributionRow[];

  const riskDistribution = ["LOW", "MEDIUM", "HIGH"].map((level) => {
    const match = riskDistributionRows.find((row) => (row.risk_level ?? "").toUpperCase() === level);
    return {
      risk_level: level,
      count: match?.count ?? 0,
    };
  });

  const recentRequests = db
    .prepare(
      `
      SELECT
        rr.id,
        u.name AS user_name,
        u.dept,
        rr.risk_level,
        rr.status,
        rr.created_at
      FROM role_requests rr
      INNER JOIN users u ON u.id = rr.user_id
      ORDER BY datetime(rr.created_at) DESC
      LIMIT 10
      `
    )
    .all() as RecentRequestRow[];

  return NextResponse.json({
    metrics: {
      requests_last_30_days: summary.requests_last_30_days ?? 0,
      high_risk_last_30_days: summary.high_risk_last_30_days ?? 0,
      pending_approvals: summary.pending_approvals ?? 0,
      approval_rate_last_30_days: summary.approval_rate_last_30_days ?? 0,
    },
    risk_distribution: riskDistribution,
    recent_requests: recentRequests,
  });
}
