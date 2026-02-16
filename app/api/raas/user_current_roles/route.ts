import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const userIdQuerySchema = z.object({
  user_id: z.string().min(1),
});

type RoleRow = {
  id: string;
  role_name: string;
  privilege_level: number;
  domain: string;
};

export async function GET(request: NextRequest) {
  const parsed = userIdQuerySchema.safeParse({
    user_id: request.nextUrl.searchParams.get("user_id"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid query parameter. `user_id` is required.",
      },
      { status: 400 }
    );
  }

  const db = getDb();

  const existingUser = db
    .prepare("SELECT id FROM users WHERE id = ?")
    .get(parsed.data.user_id) as { id: string } | undefined;

  if (!existingUser) {
    return NextResponse.json(
      { error: `User not found for user_id=${parsed.data.user_id}` },
      { status: 404 }
    );
  }

  const roles = db
    .prepare(
      `
      SELECT r.id, r.role_name, r.privilege_level, r.domain
      FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = ?
      ORDER BY r.domain ASC, r.privilege_level DESC, r.role_name ASC
      `
    )
    .all(parsed.data.user_id) as RoleRow[];

  return NextResponse.json({
    user_id: parsed.data.user_id,
    roles,
  });
}
