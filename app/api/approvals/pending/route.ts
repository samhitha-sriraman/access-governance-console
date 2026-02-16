import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

type PendingRow = {
  id: string;
  user_name: string;
  dept: string;
  risk_level: string;
  requested_roles: string;
  created_at: string;
};

export async function GET() {
  const db = getDb();

  const rows = db
    .prepare(
      `
      SELECT
        rr.id,
        u.name AS user_name,
        u.dept,
        rr.risk_level,
        rr.requested_roles,
        rr.created_at
      FROM role_requests rr
      INNER JOIN users u ON u.id = rr.user_id
      WHERE rr.status = 'PENDING'
      ORDER BY datetime(rr.created_at) DESC
      `
    )
    .all() as PendingRow[];

  const roleIds = new Set<string>();
  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.requested_roles) as string[];
      parsed.forEach((id) => roleIds.add(id));
    } catch {
      continue;
    }
  }

  const roleNameById = new Map<string, string>();
  const roleIdList = [...roleIds];
  if (roleIdList.length > 0) {
    const roleRows = db
      .prepare(
        `
        SELECT id, role_name
        FROM roles
        WHERE id IN (${roleIdList.map(() => "?").join(", ")})
        `
      )
      .all(...roleIdList) as Array<{ id: string; role_name: string }>;
    for (const role of roleRows) {
      roleNameById.set(role.id, role.role_name);
    }
  }

  const pending = rows.map((row) => {
    let roleNames: string[] = [];
    try {
      const parsed = JSON.parse(row.requested_roles) as string[];
      roleNames = parsed.map((id) => roleNameById.get(id) ?? id);
    } catch {
      roleNames = [];
    }

    return {
      id: row.id,
      user: row.user_name,
      dept: row.dept,
      risk_level: row.risk_level,
      requested_roles: roleNames,
      created_at: row.created_at,
    };
  });

  return NextResponse.json({ pending });
}
