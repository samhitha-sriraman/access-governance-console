import { notFound } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/enterprise/Card";
import { PageContainer } from "@/components/enterprise/PageContainer";
import { RiskBadge } from "@/components/enterprise/RiskBadge";
import { RequestAiSummarySection } from "@/components/enterprise/RequestAiSummarySection";
import { StepTimeline } from "@/components/enterprise/StepTimeline";
import { StatusBadge } from "@/components/enterprise/StatusBadge";
import { getDb } from "@/lib/db";

type RequestDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function RequestDetailPage({ params }: RequestDetailPageProps) {
  const { id } = await params;
  const db = getDb();
  const roleRequestColumns = db
    .prepare("PRAGMA table_info(role_requests)")
    .all() as Array<{ name: string }>;
  const hasAiSummaryColumn = roleRequestColumns.some((column) => column.name === "ai_summary");
  const selectAiSummary = hasAiSummaryColumn ? "rr.ai_summary AS ai_summary," : "NULL AS ai_summary,";

  const requestRow = db
    .prepare(
      `
      SELECT
        rr.id,
        rr.user_id,
        rr.requested_roles,
        rr.reason,
        rr.created_at,
        rr.status,
        rr.risk_score,
        rr.risk_level,
        rr.flags,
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
        user_id: string;
        requested_roles: string;
        reason: string;
        created_at: string;
        status: string;
        risk_score: number;
        risk_level: string;
        flags: string | null;
        ai_summary: string | null;
        user_name: string;
        dept: string;
        level: number;
        location: string;
      }
    | undefined;

  if (!requestRow) {
    notFound();
  }

  let requestedRoleIds: string[] = [];
  try {
    requestedRoleIds = JSON.parse(requestRow.requested_roles) as string[];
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
          .all(...requestedRoleIds) as Array<{
          id: string;
          role_name: string;
          privilege_level: number;
          domain: string;
        }>)
      : [];

  const currentRoles = db
    .prepare(
      `
      SELECT r.id, r.role_name, r.privilege_level, r.domain
      FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ?
      ORDER BY r.domain ASC, r.role_name ASC
      `
    )
    .all(requestRow.user_id) as Array<{
    id: string;
    role_name: string;
    privilege_level: number;
    domain: string;
  }>;

  let flags: string[] = [];
  try {
    if (requestRow.flags) {
      flags = JSON.parse(requestRow.flags) as string[];
    }
  } catch {
    flags = [];
  }

  let aiSummary: {
    summary: string;
    review_checks: string[];
    suggested_next_step: string;
    generated_at?: string;
  } | null = null;
  try {
    if (requestRow.ai_summary) {
      aiSummary = JSON.parse(requestRow.ai_summary) as {
        summary: string;
        review_checks: string[];
        suggested_next_step: string;
        generated_at?: string;
      };
    }
  } catch {
    aiSummary = null;
  }

  const timelineSteps: Array<{
    label: string;
    description?: string;
    state: "done" | "active" | "upcoming";
  }> = [
    {
      label: "Submitted",
      description: "Request captured in workflow.",
      state: "done",
    },
    {
      label: "Risk Assessed",
      description: "Risk score and rule checks computed.",
      state: requestRow.risk_score !== null ? "done" : "active",
    },
    {
      label: "AI Summary Generated",
      description: "Compliance summary and checklist available.",
      state: aiSummary ? "done" : requestRow.risk_score !== null ? "active" : "upcoming",
    },
    {
      label: "Approved/Rejected",
      description: "Final decision by approver.",
      state:
        requestRow.status === "APPROVED" || requestRow.status === "DENIED"
          ? "done"
          : aiSummary
            ? "active"
            : "upcoming",
    },
  ];

  return (
    <PageContainer
      title={`Request Detail: ${requestRow.id}`}
      subtitle="Detailed view of submitted access request and computed risk data."
    >
      <Card title="Request Header">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wide text-slate-500">Request ID</p>
            <p className="font-mono text-sm text-slate-800">{requestRow.id}</p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={requestRow.status} />
            <p className="text-sm text-slate-500">
              Created {new Date(requestRow.created_at).toLocaleString()}
            </p>
          </div>
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Employee Profile">
          <dl className="grid gap-2 text-sm">
            <DetailRow label="User" value={`${requestRow.user_name} (${requestRow.user_id})`} />
            <DetailRow label="Department" value={requestRow.dept} />
            <DetailRow label="Level" value={String(requestRow.level)} />
            <DetailRow label="Location" value={requestRow.location} />
          </dl>
        </Card>

        <Card title="Risk + Status">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <RiskBadge risk={requestRow.risk_level} />
              <span className="text-sm text-slate-600">Score {requestRow.risk_score}</span>
            </div>
            <div>
              <StatusBadge status={requestRow.status} />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Flags</p>
              {flags.length === 0 ? (
                <p className="text-sm text-slate-500">No flags recorded.</p>
              ) : (
                <ul className="space-y-1">
                  {flags.map((flag) => (
                    <li key={flag} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-sm text-slate-700">
                      {flag}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Current Roles">
          {currentRoles.length === 0 ? (
            <p className="text-sm text-slate-500">No current role assignments found.</p>
          ) : (
            <ul className="space-y-2">
              {currentRoles.map((role) => (
                <li
                  key={role.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                >
                  {role.role_name} <span className="text-xs text-slate-500">({role.domain}, P{role.privilege_level})</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Requested Roles">
          {requestedRoles.length === 0 ? (
            <p className="text-sm text-slate-500">No requested roles found.</p>
          ) : (
            <ul className="space-y-2">
              {requestedRoles.map((role) => (
                <li
                  key={role.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                >
                  {role.role_name} <span className="text-xs text-slate-500">({role.domain}, P{role.privilege_level})</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <Card title="Justification">
        <p className="text-sm text-slate-700">{requestRow.reason}</p>
      </Card>

      <Card title="Business Process Timeline">
        <StepTimeline steps={timelineSteps} />
      </Card>

      <RequestAiSummarySection requestId={requestRow.id} initialSummary={aiSummary} />

      <div>
        <Link
          href={`/approvals/${encodeURIComponent(requestRow.id)}`}
          className="inline-flex rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100 shadow-sm hover:bg-slate-800"
        >
          Go to Approvals Review
        </Link>
      </div>
    </PageContainer>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-800">{value}</dd>
    </div>
  );
}
