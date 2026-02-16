import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

type SodRuleRow = {
  id: string;
  role_a: string;
  role_b: string;
  severity: string;
  description: string;
};

export async function GET() {
  const db = getDb();

  const rules = db
    .prepare(
      `
      SELECT id, role_a, role_b, severity, description
      FROM sod_rules
      ORDER BY
        CASE severity
          WHEN 'HIGH' THEN 1
          WHEN 'MED' THEN 2
          ELSE 3
        END,
        id ASC
      `
    )
    .all() as SodRuleRow[];

  return NextResponse.json({ rules });
}
