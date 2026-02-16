import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const decisionSchema = z.object({
  request_id: z.string().min(1),
  approver: z.string().trim().min(2),
  decision: z.enum(["APPROVE", "REJECT"]),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request body. Expected { request_id, approver, decision: APPROVE|REJECT }.",
      },
      { status: 400 }
    );
  }

  const db = getDb();
  const requestRow = db
    .prepare("SELECT id, status FROM role_requests WHERE id = ?")
    .get(parsed.data.request_id) as { id: string; status: string } | undefined;

  if (!requestRow) {
    return NextResponse.json(
      { error: `Request not found for request_id=${parsed.data.request_id}` },
      { status: 404 }
    );
  }

  if (requestRow.status !== "PENDING") {
    return NextResponse.json(
      { error: `Request ${parsed.data.request_id} is already ${requestRow.status}.` },
      { status: 400 }
    );
  }

  const auditId = randomUUID();
  const decidedAt = new Date().toISOString();
  const nextStatus = parsed.data.decision === "APPROVE" ? "APPROVED" : "DENIED";
  const storedDecision = parsed.data.decision === "APPROVE" ? "APPROVED" : "REJECTED";

  db.transaction(() => {
    db.prepare("UPDATE role_requests SET status = ? WHERE id = ?").run(nextStatus, parsed.data.request_id);
    db.prepare(
      `
      INSERT INTO approvals (id, request_id, approver, decision, decided_at, ai_summary)
      VALUES (?, ?, ?, ?, ?, NULL)
      `
    ).run(auditId, parsed.data.request_id, parsed.data.approver, storedDecision, decidedAt);
  })();

  return NextResponse.json({
    request_id: parsed.data.request_id,
    status: nextStatus,
    decision: storedDecision,
    approver: parsed.data.approver,
    decided_at: decidedAt,
    audit_id: auditId,
  });
}
