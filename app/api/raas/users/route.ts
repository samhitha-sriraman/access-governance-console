import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const querySchema = z.object({
  query: z.string().trim().min(2),
});

type UserSearchRow = {
  id: string;
  name: string;
  org: string | null;
  dept: string;
  level: number;
  location: string;
  manager: string | null;
};

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    query: request.nextUrl.searchParams.get("query"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameter. `query` must be at least 2 characters." },
      { status: 400 }
    );
  }

  const db = getDb();
  const q = `%${parsed.data.query.toLowerCase()}%`;

  const users = db
    .prepare(
      `
      SELECT id, name, org, dept, level, location, manager
      FROM users
      WHERE
        lower(name) LIKE ?
        OR lower(id) LIKE ?
        OR lower(dept) LIKE ?
        OR lower(org) LIKE ?
      ORDER BY name ASC
      LIMIT 20
      `
    )
    .all(q, q, q, q) as UserSearchRow[];

  return NextResponse.json({ users });
}
