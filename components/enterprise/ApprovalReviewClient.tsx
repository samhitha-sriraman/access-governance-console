"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card } from "@/components/enterprise/Card";
import { RequestAiSummarySection } from "@/components/enterprise/RequestAiSummarySection";
import { RiskPanel } from "@/components/enterprise/RiskPanel";
import { StatusBadge } from "@/components/enterprise/StatusBadge";

type RoleItem = {
  id: string;
  role_name: string;
  privilege_level: number;
  domain: string;
};

type AiSummary = {
  summary: string;
  review_checks: string[];
  suggested_next_step: string;
  generated_at?: string;
};

type ApprovalReviewClientProps = {
  requestId: string;
  createdAt: string;
  status: string;
  reason: string;
  user: {
    id: string;
    name: string;
    dept: string;
    level: number;
    location: string;
  };
  currentRoles: RoleItem[];
  requestedRoles: RoleItem[];
  risk: {
    score: number;
    level: string;
    flags: string[];
    matchedConflicts: Array<{
      rule_id: string;
      existing_role: string;
      requested_role: string;
      severity: string;
      description: string;
    }>;
  };
  initialAiSummary: AiSummary | null;
};

export function ApprovalReviewClient({
  requestId,
  createdAt,
  status,
  reason,
  user,
  currentRoles,
  requestedRoles,
  risk,
  initialAiSummary,
}: ApprovalReviewClientProps) {
  const [aiSummary, setAiSummary] = useState<AiSummary | null>(initialAiSummary);
  const [approver, setApprover] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decisionResult, setDecisionResult] = useState<{
    status: string;
    decision: string;
    audit_id: string;
    decided_at: string;
  } | null>(null);

  const canDecide = useMemo(() => status === "PENDING" && !decisionResult, [status, decisionResult]);

  async function submitDecision(decision: "APPROVE" | "REJECT") {
    if (!approver.trim()) {
      setError("Approver name is required.");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/approvals/decide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request_id: requestId,
          approver: approver.trim(),
          decision,
        }),
      });
      const payload = (await response.json()) as
        | { status: string; decision: string; audit_id: string; decided_at: string }
        | { error?: string };
      if (!response.ok) {
        setError("error" in payload ? payload.error ?? "Failed to submit decision." : "Failed to submit decision.");
        return;
      }
      setDecisionResult(payload as { status: string; decision: string; audit_id: string; decided_at: string });
    } catch {
      setError("Failed to submit decision.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card title="Request Summary">
        <div className="grid gap-3 md:grid-cols-2">
          <Detail label="Request ID" value={requestId} mono />
          <Detail label="Created" value={new Date(createdAt).toLocaleString()} />
          <Detail label="Status" valueNode={<StatusBadge status={decisionResult?.status ?? status} />} />
          <Detail label="User" value={`${user.name} (${user.id})`} />
          <Detail label="Dept / Level / Location" value={`${user.dept} / ${user.level} / ${user.location}`} />
          <Detail label="Justification" value={reason} />
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-2">
        <RoleListCard title="Current Roles" roles={currentRoles} />
        <RoleListCard title="Requested Roles" roles={requestedRoles} />
      </section>

      <RiskPanel
        requestId={requestId}
        riskScore={risk.score}
        riskLevel={risk.level}
        flags={risk.flags}
        matchedConflicts={risk.matchedConflicts}
        showRequestLink={false}
      />

      <Card title="Business Process Timeline">
        <ol className="space-y-2">
          <TimelineItem label="Submitted" done />
          <TimelineItem label="Risk Assessed" done />
          <TimelineItem label="AI Summary Generated" done={Boolean(aiSummary)} active={!aiSummary} />
          <TimelineItem
            label="Approved/Rejected"
            done={Boolean(decisionResult) || status === "APPROVED" || status === "DENIED"}
            active={!decisionResult && status === "PENDING"}
          />
        </ol>
      </Card>

      <RequestAiSummarySection
        requestId={requestId}
        initialSummary={initialAiSummary}
        showWarningWhenEmpty
        onSummaryChange={setAiSummary}
      />

      <Card title="Decision">
        {error ? (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        ) : null}
        {decisionResult ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Decision recorded as {decisionResult.decision} at{" "}
              {new Date(decisionResult.decided_at).toLocaleString()} (Audit ID: {decisionResult.audit_id}).
            </div>
            <Link
              href={`/audit?request_id=${encodeURIComponent(requestId)}`}
              className="inline-flex rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Open Audit Record
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-2">
              <label htmlFor="approver" className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Approver Name
              </label>
              <input
                id="approver"
                value={approver}
                onChange={(event) => setApprover(event.target.value)}
                placeholder="e.g. Priya Raman"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => submitDecision("APPROVE")}
                disabled={!canDecide || isSubmitting}
                className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => submitDecision("REJECT")}
                disabled={!canDecide || isSubmitting}
                className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Reject
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function RoleListCard({ title, roles }: { title: string; roles: RoleItem[] }) {
  return (
    <Card title={title}>
      {roles.length === 0 ? (
        <p className="text-sm text-slate-500">No roles available.</p>
      ) : (
        <ul className="space-y-2">
          {roles.map((role) => (
            <li key={role.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              {role.role_name} <span className="text-xs text-slate-500">({role.domain}, P{role.privilege_level})</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Detail({
  label,
  value,
  valueNode,
  mono,
}: {
  label: string;
  value?: string;
  valueNode?: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      {valueNode ? (
        <div className="mt-1">{valueNode}</div>
      ) : (
        <p className={`mt-1 text-sm text-slate-800 ${mono ? "font-mono" : "font-medium"}`}>{value}</p>
      )}
    </div>
  );
}

function TimelineItem({ label, done, active }: { label: string; done?: boolean; active?: boolean }) {
  const bg = done ? "bg-emerald-500" : active ? "bg-slate-700" : "bg-slate-300";
  return (
    <li className="flex items-center gap-3">
      <span className={`h-2.5 w-2.5 rounded-full ${bg}`} />
      <span className="text-sm text-slate-700">{label}</span>
    </li>
  );
}
