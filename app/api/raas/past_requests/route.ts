import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const userIdQuerySchema = z.object({
  user_id: z.string().min(1),
});

type RequestRow = {
  id: string;
  created_at: string;
  status: string;
  risk_level: string;
  risk_score: number;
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

  const requests = db
    .prepare(
      `
      SELECT id, created_at, status, risk_level, risk_score
      FROM role_requests
      WHERE user_id = ?
      ORDER BY datetime(created_at) DESC, id DESC
      LIMIT 20
      `
    )
    .all(parsed.data.user_id) as RequestRow[];

  return NextResponse.json({
    user_id: parsed.data.user_id,
    requests,
  });
}
