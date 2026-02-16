import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  analyzeRisk,
  type RiskRole,
  type RiskSodRule,
  type RiskUser,
} from "@/lib/riskEngine";

const createRequestSchema = z.object({
  user_id: z.string().min(1),
  requested_role_ids: z.array(z.string().min(1)).min(1),
  reason: z.string().trim().min(1),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Invalid request body. Expected { user_id: string, requested_role_ids: string[], reason: string }.",
      },
      { status: 400 }
    );
  }

  const { user_id, requested_role_ids, reason } = parsed.data;
  const db = getDb();

  const user = db
    .prepare(
      `
      SELECT id, name, dept, level, location
      FROM users
      WHERE id = ?
      `
    )
    .get(user_id) as RiskUser | undefined;

  if (!user) {
    return NextResponse.json(
      { error: `User not found for user_id=${user_id}` },
      { status: 404 }
    );
  }

  const uniqueRequestedRoleIds = [...new Set(requested_role_ids)];
  const placeholders = uniqueRequestedRoleIds.map(() => "?").join(", ");

  const requestedRoles = db
    .prepare(
      `
      SELECT id, role_name, privilege_level, domain
      FROM roles
      WHERE id IN (${placeholders})
      `
    )
    .all(...uniqueRequestedRoleIds) as RiskRole[];

  const foundRoleIds = new Set(requestedRoles.map((role) => role.id));
  const missingRoleIds = uniqueRequestedRoleIds.filter((roleId) => !foundRoleIds.has(roleId));
  if (missingRoleIds.length > 0) {
    return NextResponse.json(
      { error: `Requested roles not found: ${missingRoleIds.join(", ")}` },
      { status: 404 }
    );
  }

  const currentRoles = db
    .prepare(
      `
      SELECT r.id, r.role_name, r.privilege_level, r.domain
      FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ?
      `
    )
    .all(user_id) as RiskRole[];

  const sodRules = db
    .prepare(
      `
      SELECT id, role_a, role_b, severity, description
      FROM sod_rules
      `
    )
    .all() as RiskSodRule[];

  const requestId = randomUUID();
  const createdAt = new Date().toISOString();

  const insertStmt = db.prepare(
    `
    INSERT INTO role_requests (
      id, user_id, requested_roles, reason, created_at, status, risk_score, risk_level, flags
    ) VALUES (?, ?, ?, ?, ?, 'PENDING', NULL, NULL, NULL)
    `
  );

  const updateRiskStmt = db.prepare(
    `
    UPDATE role_requests
    SET risk_score = ?, risk_level = ?, flags = ?
    WHERE id = ?
    `
  );

  const result = db.transaction(() => {
    insertStmt.run(requestId, user_id, JSON.stringify(uniqueRequestedRoleIds), reason, createdAt);
    const analysis = analyzeRisk(user, currentRoles, requestedRoles, sodRules);
    updateRiskStmt.run(
      analysis.risk_score,
      analysis.risk_level,
      JSON.stringify(analysis.flags),
      requestId
    );
    return analysis;
  })();

  return NextResponse.json({
    request_id: requestId,
    risk_score: result.risk_score,
    risk_level: result.risk_level,
    flags: result.flags,
    matched_conflicts: result.matched_conflicts,
  });
}
