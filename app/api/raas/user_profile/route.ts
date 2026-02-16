import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const userIdQuerySchema = z.object({
  user_id: z.string().min(1),
});

type UserProfileRow = {
  id: string;
  name: string;
  org: string | null;
  dept: string;
  level: number;
  location: string;
  manager: string | null;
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
  const user = db
    .prepare(
      `
      SELECT id, name, org, dept, level, location, manager
      FROM users
      WHERE id = ?
      `
    )
    .get(parsed.data.user_id) as UserProfileRow | undefined;

  if (!user) {
    return NextResponse.json(
      { error: `User not found for user_id=${parsed.data.user_id}` },
      { status: 404 }
    );
  }

  return NextResponse.json(user);
}
