import { connection } from "next/server";
import { FavoriteResults } from "@/components/content/FavoriteResults";
import { Ranking } from "@/components/content/PlayerList";
import { FavoriteSquad } from "@/components/fan/FavoriteSquad";
import { Rival } from "@/components/home/Rival";
import { PageTitle } from "@/components/ui";
import { NotConfigured } from "@/components/ui/NotConfigured";
import { Tabs } from "@/components/ui/Tabs";
import { type Athlete, getCompetitionAthletes } from "@/lib/data/competitions";
import { getOwnTeam } from "@/lib/data/matches";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// voltar a esta aba em até 30 s abre na hora, sem buscar tudo de novo
export const unstable_dynamicStaleTime = 30;

export const metadata = { title: "Elenco" };

export default async function ElencoPage() {
  await connection();
  if (!isSupabaseConfigured) return <NotConfigured />;
  const db = await createClient();
  const [team, favorites] = await Promise.all([getOwnTeam(db), db.rpc("get_favorite_results")]);
  if (favorites.error) throw favorites.error;
  const [players, stats, enrolled] = team
    ? await Promise.all([
        db.from("players").select("*").eq("team_id", team.id).order("shirt_number"),
        db.from("player_season_stats").select("*").eq("team_id", team.id),
        db.from("competition_players").select("past_goals, past_games, competition:competitions!inner(id, name, season), player:players!inner(id, nickname, team_id)").eq("player.team_id", team.id),
      ])
    : [{ data: [], error: null }, { data: [], error: null }, { data: [], error: null }];
  if (players.error || stats.error || enrolled.error) throw players.error ?? stats.error ?? enrolled.error;
  const squad = (players.data ?? []).filter((p) => p.active);

  const rows = enrolled.data ?? [];
  const athletes = team ? await getCompetitionAthletes(db, team.id) : new Map<string, Athlete[]>();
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
            content: <Rival title={`Elenco na ${c.name}`} coach={null} players={(athletes.get(c.id) ?? []).map((a) => ({ id: a.id, nickname: a.nickname, past_goals: a.goals, past_games: a.games }))} />,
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
