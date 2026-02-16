import { notFound } from "next/navigation";
import { ApprovalReviewClient } from "@/components/enterprise/ApprovalReviewClient";
import { PageContainer } from "@/components/enterprise/PageContainer";
import { getDb } from "@/lib/db";
import { analyzeRisk, type RiskRole, type RiskSodRule, type RiskUser } from "@/lib/riskEngine";

type ApprovalReviewPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ApprovalReviewPage({ params }: ApprovalReviewPageProps) {
  const { id } = await params;
  const db = getDb();
  const roleRequestColumns = db
    .prepare("PRAGMA table_info(role_requests)")
    .all() as Array<{ name: string }>;
  const hasAiSummaryColumn = roleRequestColumns.some((column) => column.name === "ai_summary");
  const selectAiSummary = hasAiSummaryColumn ? "rr.ai_summary AS ai_summary," : "NULL AS ai_summary,";

  const row = db
    .prepare(
      `
      SELECT
        rr.id,
        rr.created_at,
        rr.status,
        rr.risk_level,
        rr.risk_score,
        rr.flags,
        rr.reason,
        rr.requested_roles,
        rr.user_id,
        ${selectAiSummary}
        u.name AS user_name,
        u.dept,
        u.level,
        u.location
      FROM role_requests rr
      INNER JOIN users u ON u.id = rr.user_id
      WHERE rr.id = ?
      `
    )
    .get(id) as
    | {
        id: string;
        created_at: string;
        status: string;
        risk_level: string;
        risk_score: number;
        flags: string | null;
        reason: string;
        requested_roles: string;
        user_id: string;
        ai_summary: string | null;
        user_name: string;
        dept: string;
        level: number;
        location: string;
      }
    | undefined;

  if (!row) notFound();

  let requestedRoleIds: string[] = [];
  try {
    requestedRoleIds = JSON.parse(row.requested_roles) as string[];
  } catch {
    requestedRoleIds = [];
  }

  const requestedRoles =
    requestedRoleIds.length > 0
      ? (db
          .prepare(
            `
            SELECT id, role_name, privilege_level, domain
            FROM roles
            WHERE id IN (${requestedRoleIds.map(() => "?").join(", ")})
            `
          )
          .all(...requestedRoleIds) as RiskRole[])
      : [];

  const currentRoles = db
    .prepare(
      `
      SELECT r.id, r.role_name, r.privilege_level, r.domain
      FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ?
      `
    )
    .all(row.user_id) as RiskRole[];

  const sodRules = db
    .prepare(
      `
      SELECT id, role_a, role_b, severity, description
      FROM sod_rules
      `
    )
    .all() as RiskSodRule[];

  const user: RiskUser = {
    id: row.user_id,
    name: row.user_name,
    dept: row.dept,
    level: row.level,
    location: row.location,
  };

  const analysis = analyzeRisk(user, currentRoles, requestedRoles, sodRules);
  let flags = analysis.flags;
  try {
    if (row.flags) {
      flags = JSON.parse(row.flags) as string[];
    }
  } catch {
    flags = analysis.flags;
  }

  let initialAiSummary: {
    summary: string;
    review_checks: string[];
    suggested_next_step: string;
    generated_at?: string;
  } | null = null;
  try {
    if (row.ai_summary) {
      initialAiSummary = JSON.parse(row.ai_summary) as {
        summary: string;
        review_checks: string[];
        suggested_next_step: string;
        generated_at?: string;
      };
    }
  } catch {
    initialAiSummary = null;
  }

  return (
    <PageContainer
      title={`Approvals Review: ${row.id}`}
      subtitle="Review request context before final approval decision."
    >
      <ApprovalReviewClient
        requestId={row.id}
        createdAt={row.created_at}
        status={row.status}
        reason={row.reason}
        user={user}
        currentRoles={currentRoles}
        requestedRoles={requestedRoles}
        risk={{
          score: row.risk_score ?? analysis.risk_score,
          level: row.risk_level ?? analysis.risk_level,
          flags,
          matchedConflicts: analysis.matched_conflicts,
        }}
        initialAiSummary={initialAiSummary}
      />
    </PageContainer>
  );
}
