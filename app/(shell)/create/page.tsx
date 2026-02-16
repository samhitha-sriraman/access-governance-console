import { PageContainer } from "@/components/enterprise/PageContainer";
import { CreateRequestForm } from "@/components/enterprise/CreateRequestForm";
import { getDb } from "@/lib/db";

export default function CreatePage() {
  const db = getDb();

  const roles = db
    .prepare(
      `
      SELECT id, role_name, privilege_level, domain
      FROM roles
      ORDER BY domain ASC, role_name ASC
      `
    )
    .all() as Array<{
    id: string;
    role_name: string;
    privilege_level: number;
    domain: string;
  }>;

  return (
    <PageContainer
      title="Create Request"
      subtitle="Submit a new access request and review computed risk before approval."
    >
      <CreateRequestForm roles={roles} />
    </PageContainer>
  );
}
