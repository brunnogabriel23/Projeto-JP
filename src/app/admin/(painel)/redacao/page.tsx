import { Newsroom } from "@/components/admin/resources";
import { PageTitle } from "@/components/ui";
import { requireRole } from "@/lib/data/staff";

export default async function NewsroomPage() {
  await requireRole("admin", "redator");
  return <><PageTitle>Redação</PageTitle><Newsroom /></>;
}
