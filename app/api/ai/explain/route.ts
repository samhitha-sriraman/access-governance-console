import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeRisk, type RiskRole, type RiskSodRule, type RiskUser } from "@/lib/riskEngine";
import { getDb } from "@/lib/db";

const inputSchema = z.object({
  request_id: z.string().min(1),
});

const aiExplainSchema = z.object({
  summary: z.string().min(1),
  review_checks: z.array(z.string().min(1)).min(3).max(6),
  suggested_next_step: z.string().min(1),
});

const storedAiExplainSchema = aiExplainSchema.extend({
  generated_at: z.string().datetime(),
});

type RoleRequestRow = {
  id: string;
  user_id: string;
  requested_roles: string;
  reason: string;
  created_at: string;
  status: string;
  risk_score: number | null;
  risk_level: string | null;
  flags: string | null;
};

function normalizeRequestedRoleIds(raw: string) {
  const parsed = z.array(z.string().min(1)).safeParse(JSON.parse(raw));
  if (!parsed.success) return [];
  return [...new Set(parsed.data)];
}

function parseFlags(flags: string | null) {
  if (!flags) return [];
  const parsed = z.array(z.string()).safeParse(JSON.parse(flags));
  return parsed.success ? parsed.data : [];
}

async function generateOpenAiExplanation(context: {
  request_id: string;
  user: RiskUser;
  reason: string;
  status: string;
  created_at: string;
  current_roles: RiskRole[];
  requested_roles: RiskRole[];
  matched_conflicts: Array<{
    rule_id: string;
    existing_role: string;
    requested_role: string;
    severity: string;
    description: string;
  }>;
  risk_score: number;
  risk_level: string;
  flags: string[];
}) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const systemPrompt =
    "You are a compliance officer assistant. Use concise, audit-friendly language. Return JSON only with keys: summary, review_checks, suggested_next_step.";

  const userPrompt = [
    "Create a concise access review explanation from this structured context.",
    "Keep summary 2-4 sentences, review_checks 3-6 bullets, suggested_next_step 1 sentence.",
    "",
    JSON.stringify(context, null, 2),
  ].join("\n");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 220,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) return null;

  const completion = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) return null;

  const parsed = aiExplainSchema.safeParse(JSON.parse(content));
  return parsed.success ? parsed.data : null;
}

function buildDeterministicExplanation(input: {
  user: RiskUser;
  reason: string;
  current_roles: RiskRole[];
  requested_roles: RiskRole[];
  matched_conflicts: Array<{
    rule_id: string;
    existing_role: string;
    requested_role: string;
    severity: string;
    description: string;
  }>;
  risk_score: number;
  risk_level: string;
  flags: string[];
}) {
  const summaryParts = [
    `${input.user.name} (${input.user.dept}) requested ${input.requested_roles.length} additional role(s) for reason: "${input.reason}".`,
    `Computed risk is ${input.risk_score} (${input.risk_level}).`,
  ];
  if (input.matched_conflicts.length > 0) {
    summaryParts.push(
      `Detected ${input.matched_conflicts.length} SoD conflict match(es) across current and requested access.`
    );
  } else {
    summaryParts.push("No direct SoD conflict was found against the current role set.");
  }

  const review_checks = [
    `Validate business need alignment for requested roles: ${input.requested_roles.map((role) => role.role_name).join(", ")}.`,
    `Confirm manager and control-owner approval for ${input.user.dept} access expansion.`,
    input.flags.length > 0
      ? `Review risk flags: ${input.flags.join(" | ")}.`
      : "Review baseline controls for least-privilege and time-bound access.",
    input.matched_conflicts.length > 0
      ? `Examine SoD pairs: ${input.matched_conflicts
          .map((conflict) => `${conflict.existing_role} vs ${conflict.requested_role} (${conflict.severity})`)
          .join("; ")}.`
      : "Verify no latent SoD issues in adjacent workflows.",
  ].slice(0, 6);

  const suggested_next_step =
    input.risk_level === "HIGH"
      ? "Escalate to senior approver and require documented mitigation before provisioning."
      : "Proceed with standard approval workflow and enable post-provisioning access review.";

  return {
    summary: summaryParts.join(" "),
    review_checks,
    suggested_next_step,
  };
}

function ensureAiSummaryColumn() {
  const db = getDb();
  const columns = db
    .prepare("PRAGMA table_info(role_requests)")
    .all() as Array<{ name: string }>;
  const hasColumn = columns.some((column) => column.name === "ai_summary");
  if (!hasColumn) {
    db.exec("ALTER TABLE role_requests ADD COLUMN ai_summary TEXT");
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body. Expected { request_id: string }." },
      { status: 400 }
    );
  }

  const db = getDb();
  const roleRequest = db
    .prepare(
      `
      SELECT id, user_id, requested_roles, reason, created_at, status, risk_score, risk_level, flags
      FROM role_requests
      WHERE id = ?
      `
    )
    .get(parsed.data.request_id) as RoleRequestRow | undefined;

  if (!roleRequest) {
    return NextResponse.json(
      { error: `Request not found for request_id=${parsed.data.request_id}` },
      { status: 404 }
    );
  }

  const user = db
    .prepare(
      `
      SELECT id, name, dept, level, location
      FROM users
      WHERE id = ?
      `
    )
    .get(roleRequest.user_id) as RiskUser | undefined;

  if (!user) {
    return NextResponse.json(
      { error: `User not found for user_id=${roleRequest.user_id}` },
      { status: 404 }
    );
  }

  const current_roles = db
    .prepare(
      `
      SELECT r.id, r.role_name, r.privilege_level, r.domain
      FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ?
      `
    )
    .all(roleRequest.user_id) as RiskRole[];

  const requestedRoleIds = normalizeRequestedRoleIds(roleRequest.requested_roles);
  if (requestedRoleIds.length === 0) {
    return NextResponse.json(
      { error: `No valid requested role IDs found on request ${roleRequest.id}` },
      { status: 400 }
    );
  }

  const placeholders = requestedRoleIds.map(() => "?").join(", ");
  const requested_roles = db
    .prepare(
      `
      SELECT id, role_name, privilege_level, domain
      FROM roles
      WHERE id IN (${placeholders})
      `
    )
    .all(...requestedRoleIds) as RiskRole[];

  const sod_rules = db
    .prepare(
      `
      SELECT id, role_a, role_b, severity, description
      FROM sod_rules
      `
    )
    .all() as RiskSodRule[];

  const analysis = analyzeRisk(user, current_roles, requested_roles, sod_rules);
  const effectiveRiskScore = roleRequest.risk_score ?? analysis.risk_score;
  const effectiveRiskLevel = roleRequest.risk_level ?? analysis.risk_level;
  const effectiveFlags =
    roleRequest.flags && parseFlags(roleRequest.flags).length > 0
      ? parseFlags(roleRequest.flags)
      : analysis.flags;

  const context = {
    request_id: roleRequest.id,
    user,
    reason: roleRequest.reason,
    status: roleRequest.status,
    created_at: roleRequest.created_at,
    current_roles,
    requested_roles,
    matched_conflicts: analysis.matched_conflicts,
    risk_score: effectiveRiskScore,
    risk_level: effectiveRiskLevel,
    flags: effectiveFlags,
  };

  let output = await generateOpenAiExplanation(context);
  if (!output) {
    output = buildDeterministicExplanation(context);
  }

  const persistedOutput = {
    ...output,
    generated_at: new Date().toISOString(),
  };
  const validatedPersistedOutput = storedAiExplainSchema.parse(persistedOutput);

  ensureAiSummaryColumn();
  db.prepare("UPDATE role_requests SET ai_summary = ? WHERE id = ?").run(
    JSON.stringify(validatedPersistedOutput),
    roleRequest.id
  );

  return NextResponse.json(validatedPersistedOutput);
}
