import { connection } from "next/server";
import { ExactRanking } from "@/components/fan/ExactRanking";
import { AutoRefresh } from "@/components/home/AutoRefresh";
import { Calendar } from "@/components/home/Calendar";
import { NextMatch, Performance, RecentForm, Tournaments } from "@/components/home/Overview";
import { PlayerOfMonth } from "@/components/home/PlayerOfMonth";
import { Rival } from "@/components/home/Rival";
import { MatchCard } from "@/components/match/MatchCard";
import { MatchList } from "@/components/match/MatchList";
import { PushButton } from "@/components/pwa/PushButton";
import { EmptyState } from "@/components/ui";
import { NotConfigured } from "@/components/ui/NotConfigured";
import { Tabs } from "@/components/ui/Tabs";
import { getClubMatches, getOwnTeam, getTournaments } from "@/lib/data/matches";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isLive } from "@/lib/utils/clock";
import { countdownLabel } from "@/lib/utils/dates";

export default async function InicioPage() {
  await connection();
  if (!isSupabaseConfigured) return <NotConfigured />;

  const db = await createClient();
  const [team, exact] = await Promise.all([getOwnTeam(db), db.rpc("get_exact_ranking", { p_limit: 50 })]);
  if (exact.error) throw exact.error;
  const [matches, tournaments] = team ? await Promise.all([getClubMatches(db, team.id), getTournaments(db, team.id)]) : [[], []];
  const live = matches.filter((m) => isLive(m.status));
  const upcoming = matches.filter((m) => m.status === "pre_jogo" || m.status === "adiado").reverse();
  const results = matches.filter((m) => m.status === "encerrado");
  const next = upcoming.find((m) => m.status === "pre_jogo" && countdownLabel(m.kickoff_at) !== "A confirmar");

  const rivalId = next && team ? (next.home_team_id === team.id ? next.away_team_id : next.home_team_id) : null;
  const [rival, rivalSquad] = rivalId
    ? await Promise.all([
        db.from("teams").select("name, coach_name").eq("id", rivalId).single(),
        db.from("players").select("id, nickname, past_goals, past_games").eq("team_id", rivalId).eq("active", true),
      ])
    : [null, null];

  const details = (
    <>
      {live.map((m) => <MatchCard key={m.id} match={m} />)}
      {next ? <NextMatch match={next} /> : <EmptyState title="Nenhum jogo marcado" text="Assim que sair a data, ela aparece aqui." />}
      {rival?.data && <Rival title={`Adversário: ${rival.data.name}`} coach={rival.data.coach_name} players={rivalSquad?.data ?? []} />}
      {team && <RecentForm results={results} teamId={team.id} />}
      {team && <Performance results={results} teamId={team.id} past={{ wins: team.past_wins, draws: team.past_draws, losses: team.past_losses }} />}
      <Tournaments list={tournaments} />
      <PushButton />
    </>
  );

  return (
    <>
      <h1 className="sr-only">Jovem Plan</h1>
      <AutoRefresh live={live.length > 0} kickoffs={upcoming.map((m) => m.kickoff_at)} />
      <PlayerOfMonth />
      <Tabs
        tabs={[
          { id: "detalhes", label: "Detalhes", content: details },
          { id: "partidas", label: "Partidas", content: team ? <MatchList matches={matches} teamId={team.id} /> : null },
          { id: "calendario", label: "Calendário", content: team ? <Calendar matches={matches} teamId={team.id} /> : null },
          { id: "bolao", label: "Bolão", content: <ExactRanking rows={exact.data ?? []} /> },
        ]}
      />
    </>
  );
}
