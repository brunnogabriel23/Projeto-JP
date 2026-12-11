import { connection } from "next/server";
import { FavoriteResults } from "@/components/content/FavoriteResults";
import { Ranking } from "@/components/content/PlayerList";
import { FavoriteSquad } from "@/components/fan/FavoriteSquad";
import { Rival } from "@/components/home/Rival";
import { PageTitle } from "@/components/ui";
import { NotConfigured } from "@/components/ui/NotConfigured";
import { Tabs } from "@/components/ui/Tabs";
import { getOwnTeam } from "@/lib/data/matches";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Elenco" };

export default async function ElencoPage() {
  await connection();
  if (!isSupabaseConfigured) return <NotConfigured />;
  const db = await createClient();
  const team = await getOwnTeam(db);
  const [players, stats] = team
    ? await Promise.all([
        db.from("players").select("*").eq("team_id", team.id).order("shirt_number"),
        db.from("player_season_stats").select("*").eq("team_id", team.id),
      ])
    : [{ data: [], error: null }, { data: [], error: null }];
  if (players.error || stats.error) throw players.error ?? stats.error;
  const favorites = await db.rpc("get_favorite_results");
  if (favorites.error) throw favorites.error;
  const squad = (players.data ?? []).filter((p) => p.active);

  const enrolled = team
    ? await db.from("competition_players").select("past_goals, past_games, competition:competitions!inner(id, name, season), player:players!inner(id, nickname, team_id)").eq("player.team_id", team.id)
    : { data: [], error: null };
  if (enrolled.error) throw enrolled.error;
  const rows = enrolled.data ?? [];
  const competitions = [...new Map(rows.map((r) => [r.competition.id, r.competition])).values()].sort((a, b) => b.season - a.season);

  // temporada = a mais recente com jogos (0 = amistosos, só se não houver outra)
  const season = Math.max(0, ...(stats.data ?? []).map((s) => s.season ?? 0));
  const current = (stats.data ?? []).filter((s) => s.season === season);

  return (
    <>
      <PageTitle>Elenco</PageTitle>
      <Tabs
        tabs={[
          ...competitions.map((c) => ({
            id: c.id,
            label: c.name,
            content: <Rival title={`Elenco na ${c.name}`} coach={null} players={rows.filter((r) => r.competition.id === c.id).map((r) => ({ id: r.player.id, nickname: r.player.nickname, past_goals: r.past_goals, past_games: r.past_games }))} />,
          })),
          { id: "elenco", label: "Jogadores", content: <FavoriteSquad players={squad} /> },
          { id: "preferidos", label: "Preferidos", content: <FavoriteResults rows={favorites.data ?? []} players={players.data ?? []} /> },
          { id: "artilharia", label: "Artilharia", content: <Ranking rows={current} field="goals" unit="gols" /> },
          { id: "assistencias", label: "Assistências", content: <Ranking rows={current} field="assists" unit="assist." /> },
        ]}
      />
    </>
  );
}
