import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const querySchema = z.object({
  status: z.enum(["ALL", "PENDING", "APPROVED", "REJECTED"]).optional().default("ALL"),
  risk_level: z.enum(["ALL", "LOW", "MEDIUM", "HIGH"]).optional().default("ALL"),
  department: z.string().optional().default("ALL"),
  date_range: z.enum(["7", "30", "90", "CUSTOM"]).optional().default("30"),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  request_id: z.string().optional(),
});

type AuditRow = {
  id: string;
  user_name: string;
  dept: string;
  risk_level: string;
  status: string;
  approver: string | null;
  decided_at: string | null;
};

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    status: request.nextUrl.searchParams.get("status") ?? undefined,
    risk_level: request.nextUrl.searchParams.get("risk_level") ?? undefined,
    department: request.nextUrl.searchParams.get("department") ?? undefined,
    date_range: request.nextUrl.searchParams.get("date_range") ?? undefined,
    start_date: request.nextUrl.searchParams.get("start_date") ?? undefined,
    end_date: request.nextUrl.searchParams.get("end_date") ?? undefined,
    request_id: request.nextUrl.searchParams.get("request_id") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid filter values." }, { status: 400 });
  }

  if (
    parsed.data.date_range === "CUSTOM" &&
    (!parsed.data.start_date || !parsed.data.end_date)
  ) {
    return NextResponse.json(
      { error: "start_date and end_date are required for CUSTOM date range." },
      { status: 400 }
    );
  }

  const db = getDb();

  const where: string[] = [];
  const params: string[] = [];

  if (parsed.data.request_id) {
    where.push("rr.id = ?");
    params.push(parsed.data.request_id);
  }

  if (parsed.data.status !== "ALL") {
    if (parsed.data.status === "REJECTED") {
      where.push("rr.status = 'DENIED'");
    } else {
      where.push("rr.status = ?");
      params.push(parsed.data.status);
    }
  }

  if (parsed.data.risk_level !== "ALL") {
    where.push("rr.risk_level = ?");
    params.push(parsed.data.risk_level);
  }

  if (parsed.data.department !== "ALL") {
    where.push("u.dept = ?");
    params.push(parsed.data.department);
  }

  if (parsed.data.date_range === "CUSTOM") {
    where.push("date(rr.created_at) BETWEEN date(?) AND date(?)");
    params.push(parsed.data.start_date ?? "", parsed.data.end_date ?? "");
  } else {
    where.push(`datetime(rr.created_at) >= datetime('now', '-${parsed.data.date_range} days')`);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `
      SELECT
        rr.id,
        u.name AS user_name,
        u.dept,
        rr.risk_level,
        rr.status,
        la.approver,
        la.decided_at
      FROM role_requests rr
      INNER JOIN users u ON u.id = rr.user_id
      LEFT JOIN (
        SELECT a1.request_id, a1.approver, a1.decided_at
        FROM approvals a1
        INNER JOIN (
          SELECT request_id, MAX(datetime(decided_at)) AS max_decided_at
          FROM approvals
          GROUP BY request_id
        ) latest ON latest.request_id = a1.request_id AND datetime(a1.decided_at) = latest.max_decided_at
      ) la ON la.request_id = rr.id
      ${whereClause}
      ORDER BY datetime(rr.created_at) DESC
      `
    )
    .all(...params) as AuditRow[];

  const departments = db
    .prepare("SELECT DISTINCT dept FROM users ORDER BY dept ASC")
    .all() as Array<{ dept: string }>;

  return NextResponse.json({
    rows: rows.map((row) => ({
      id: row.id,
      user: row.user_name,
      dept: row.dept,
      risk_level: row.risk_level,
      status: row.status === "DENIED" ? "REJECTED" : row.status,
      approver: row.approver ?? "-",
      decision_date: row.decided_at,
    })),
    departments: departments.map((item) => item.dept),
  });
}
