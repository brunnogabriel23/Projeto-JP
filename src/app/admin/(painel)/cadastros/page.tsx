import { Registry } from "@/components/admin/resources";
import { PageTitle } from "@/components/ui";
import { requireRole } from "@/lib/data/staff";

export default async function RegistryPage() {
  await requireRole("admin");
  return <><PageTitle>Cadastros</PageTitle><Registry /></>;
}
