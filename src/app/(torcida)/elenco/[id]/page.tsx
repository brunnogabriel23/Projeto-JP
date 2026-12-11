import { notFound } from "next/navigation";
import { Avatar } from "@/components/content/PlayerList";
import { Card } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { positionLabel } from "@/lib/utils/labels";

export const metadata = { title: "Jogador" };

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await createClient();
  const [player, stats] = await Promise.all([
    db.from("players").select("*").eq("id", id).maybeSingle(),
    db.from("player_season_stats").select("*").eq("player_id", id).order("season", { ascending: false }),
  ]);
  if (player.error || stats.error) throw player.error ?? stats.error;
  if (!player.data) notFound();
  const p = player.data;

  return (
    <div className="space-y-4">
      <Card className="flex flex-col items-center gap-2 text-center">
        <Avatar url={p.photo_url} number={p.shirt_number} size={128} />
        <h1 className="text-3xl font-black">{p.nickname}</h1>
        <p className="text-muted">{p.position ? positionLabel[p.position] : "Jogador"} · Camisa {p.shirt_number ?? "–"}</p>
      </Card>
      {stats.data.map((s) => (
        <Card key={s.season}>
          <h2 className="mb-3 font-black">{s.season ? `Temporada ${s.season}` : "Amistosos"}</h2>
          <dl className="grid grid-cols-3 gap-3 text-center">
            {[["Jogos", s.matches_played], ["Gols", s.goals], ["Assist.", s.assists], ["Amarelos", s.yellow_cards], ["Vermelhos", s.red_cards]].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse rounded-xl bg-surface-2 p-2">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-2xl font-black">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
      {!stats.data.length && <p className="text-center text-muted">Ainda sem jogos registrados.</p>}
    </div>
  );
}
