import { Award, Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/content/PlayerList";
import { PlayerMatches } from "@/components/content/PlayerMatches";
import { Card } from "@/components/ui";
import { matchSummary } from "@/lib/data/matches";
import { createClient } from "@/lib/supabase/server";
import { positionLabel } from "@/lib/utils/labels";

export const metadata = { title: "Jogador" };

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = await createClient();
  const [player, stats, lineups, events, pom, craque, pastMvp] = await Promise.all([
    db.from("players").select("*").eq("id", id).maybeSingle(),
    db.from("player_season_stats").select("*").eq("player_id", id).order("season", { ascending: false }),
    db.from("match_lineups").select("match_id").eq("player_id", id),
    db.from("match_events").select("match_id, type, player_id, assist_player_id").or(`player_id.eq.${id},assist_player_id.eq.${id},player_in_id.eq.${id}`),
    db.rpc("get_pom_winners"),
    db.rpc("get_craque_awards"),
    db.from("competition_players").select("past_mvp").eq("player_id", id),
  ]);
  if (player.error || stats.error || lineups.error || events.error) throw player.error ?? stats.error ?? lineups.error ?? events.error;
  if (pom.error || craque.error || pastMvp.error) throw pom.error ?? craque.error ?? pastMvp.error;
  if (!player.data) notFound();
  const p = player.data;

  // histórico: jogos encerrados em que ele entrou em campo ou fez algum lance
  const matchIds = [...new Set([...lineups.data.map((l) => l.match_id), ...events.data.map((e) => e.match_id)])];
  const history = matchIds.length ? await db.from("matches").select(matchSummary).in("id", matchIds).eq("status", "encerrado").order("kickoff_at", { ascending: false }) : null;
  if (history?.error) throw history.error;
  // selos: Jogador do mês e Melhor da partida (votos no app + prêmios de antes do app)
  const monthAwards = (pom.data ?? []).filter((w) => w.player_id === id).length;
  const matchAwards = (craque.data ?? []).filter((c) => c.player_id === id).reduce((n, c) => n + Number(c.awards), 0) + pastMvp.data.reduce((n, r) => n + r.past_mvp, 0);
  const badges = [
    { label: "Jogador do mês", count: monthAwards, Icon: Trophy },
    { label: "Melhor da partida", count: matchAwards, Icon: Award },
  ].filter((b) => b.count >= 1);
  const total = stats.data.reduce(
    (t, s) => ({ jogos: t.jogos + (s.matches_played ?? 0), gols: t.gols + (s.goals ?? 0), assist: t.assist + (s.assists ?? 0), amarelos: t.amarelos + (s.yellow_cards ?? 0), vermelhos: t.vermelhos + (s.red_cards ?? 0) }),
    { jogos: 0, gols: 0, assist: 0, amarelos: 0, vermelhos: 0 },
  );

  return (
    <div className="space-y-4">
      <Card className="flex flex-col items-center gap-2 text-center">
        <Avatar url={p.photo_url} number={p.shirt_number} size={128} />
        <h1 className="text-3xl font-black">{p.nickname}</h1>
        {p.full_name && p.full_name !== p.nickname && <p className="text-sm text-muted">{p.full_name}</p>}
        <p className="text-muted">{p.position ? positionLabel[p.position] : "Jogador"} · Camisa {p.shirt_number ?? "–"}</p>
      </Card>
      {badges.length > 0 && (
        <Card className={`grid gap-3 ${badges.length > 1 ? "grid-cols-2" : ""}`}>
          {badges.map(({ label, count, Icon }) => (
            <div key={label} className="flex flex-col items-center gap-1 rounded-xl bg-surface-2 p-3 text-center">
              <Icon aria-hidden className="size-7 text-accent" />
              <span className="text-sm font-bold">{label}</span>
              <span className="text-2xl font-black">×{count}</span>
            </div>
          ))}
        </Card>
      )}
      {stats.data.length > 1 && (
        <Card>
          <h2 className="mb-3 font-black">Total na Jovem Plan</h2>
          <dl className="grid grid-cols-3 gap-3 text-center">
            {[["Jogos", total.jogos], ["Gols", total.gols], ["Assist.", total.assist], ["Amarelos", total.amarelos], ["Vermelhos", total.vermelhos]].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse rounded-xl bg-surface-2 p-2">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-2xl font-black">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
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
      {history?.data.length ? (
        <Card>
          <h2 className="mb-1 font-black">Histórico de partidas</h2>
          <PlayerMatches matches={history.data} events={events.data} playerId={p.id} teamId={p.team_id} />
        </Card>
      ) : null}
      {!stats.data.length && !history?.data.length && <p className="text-center text-muted">Ainda sem jogos registrados.</p>}
    </div>
  );
}
