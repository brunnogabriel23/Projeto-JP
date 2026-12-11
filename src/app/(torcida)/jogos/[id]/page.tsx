import { notFound } from "next/navigation";
import { MatchCenter } from "@/components/match/MatchCenter";
import { getMatchData } from "@/lib/data/matches";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Jogo" };

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getMatchData(await createClient(), id);
  if (!data) notFound();
  return <MatchCenter initial={data} />;
}
