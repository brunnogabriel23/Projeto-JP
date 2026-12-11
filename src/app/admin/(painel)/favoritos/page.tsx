import { FavoritesPartial } from "@/components/admin/FavoritesPartial";
import { PageTitle } from "@/components/ui";
import { requireRole } from "@/lib/data/staff";

export default async function FavoritesPage() {
  await requireRole("admin");
  return <><PageTitle>Favoritos da torcida</PageTitle><FavoritesPartial /></>;
}
