import { z } from "zod";
import { getDb } from "@/lib/db";

export const accessRequestRowSchema = z.object({
  id: z.string().uuid(),
  display_name: z.string(),
  email: z.string().email(),
  department: z.string(),
  system_name: z.string(),
  data_classification: z.enum(["public", "internal", "confidential", "restricted"]),
  access_level: z.enum(["read", "write", "admin"]),
  business_justification: z.string(),
  status: z.enum(["pending", "approved", "denied"]),
  requested_at: z.string(),
});

export type AccessRequestRow = z.infer<typeof accessRequestRowSchema>;

export function getAccessRequests(): AccessRequestRow[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT
        ar.id,
        i.display_name,
        i.email,
        i.department,
        s.system_name,
        s.data_classification,
        ar.access_level,
        ar.business_justification,
        ar.status,
        ar.requested_at
      FROM access_requests ar
      INNER JOIN identities i ON i.id = ar.identity_id
      INNER JOIN systems s ON s.id = ar.system_id
      ORDER BY ar.requested_at DESC
      `
    )
    .all();

  return z.array(accessRequestRowSchema).parse(rows);
}
