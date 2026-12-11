import { Team } from "@/components/admin/Team";
import { PageTitle } from "@/components/ui";
import { requireRole } from "@/lib/data/staff";

export default async function TeamPage() {
  await requireRole("admin");
  return <><PageTitle>Equipe</PageTitle><Team /></>;
}
