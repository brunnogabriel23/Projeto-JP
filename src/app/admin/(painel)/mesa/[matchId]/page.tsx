import { notFound } from "next/navigation";
import { MatchDesk } from "@/components/admin/MatchDesk";
import { getMatchData } from "@/lib/data/matches";
import { requireRole } from "@/lib/data/staff";
import { createClient } from "@/lib/supabase/server";

export default async function DeskPage({ params }: { params: Promise<{ matchId: string }> }) {
  await requireRole("admin", "mesario");
  const { matchId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(matchId)) notFound();
  const data = await getMatchData(await createClient(), matchId);
  if (!data) notFound();
  return <MatchDesk initial={data} />;
}
