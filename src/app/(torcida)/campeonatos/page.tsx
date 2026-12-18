import { connection } from "next/server";
import { AthleteList, Leaders, Scorers } from "@/components/content/Athletes";
import { Knockout } from "@/components/content/Knockout";
import { StandingsTable } from "@/components/content/StandingsTable";
import { MatchCard } from "@/components/match/MatchCard";
import { EmptyState, PageTitle } from "@/components/ui";
import { NotConfigured } from "@/components/ui/NotConfigured";
import { Tabs } from "@/components/ui/Tabs";
import { getCompetitionAthletes } from "@/lib/data/competitions";
import { getClubMatches, getOwnTeam, matchSummary } from "@/lib/data/matches";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Campeonatos" };

export default async function CampeonatosPage() {
  await connection();
  if (!isSupabaseConfigured) return <NotConfigured />;
  const db = await createClient();
  const team = await getOwnTeam(db);
  if (!team) return <EmptyState title="Time não cadastrado" text="Cadastre o clube no painel." />;

  const [competitions, entries, standings, matches, athletes, knockout] = await Promise.all([
    db.from("competitions").select("id, name, season"),
    db.from("competition_teams").select("competition_id").eq("team_id", team.id),
    db.from("standings_view").select("*").order("position"),
    getClubMatches(db, team.id),
    getCompetitionAthletes(db, team.id),
    // mata-mata de todos os times (o chaveamento inteiro), não só os nossos jogos
    db.from("matches").select(matchSummary).eq("counts_for_standings", false).not("competition_id", "is", null).order("kickoff_at"),
  ]);
  const failed = competitions.error ?? entries.error ?? standings.error ?? knockout.error;
  if (failed) throw failed;

  // os campeonatos em que o clube está inscrito ou tem jogo; o do jogo mais recente (ou futuro) vem primeiro
  const ours = new Set([...(entries.data ?? []).map((e) => e.competition_id), ...matches.map((m) => m.competition_id)]);
  const last = (id: string) => matches.filter((m) => m.competition_id === id).map((m) => m.kickoff_at).sort().at(-1) ?? "";
  const list = (competitions.data ?? []).filter((c) => ours.has(c.id)).sort((a, b) => last(b.id).localeCompare(last(a.id)) || b.season - a.season);
  const repeated = (name: string) => list.filter((c) => c.name === name).length > 1;

  const tabs = list.map((c) => {
    const games = matches.filter((m) => m.competition_id === c.id).sort((a, b) => b.kickoff_at.localeCompare(a.kickoff_at));
    const rows = (standings.data ?? []).filter((r) => r.competition_id === c.id);
    const squad = athletes.get(c.id) ?? [];
    const bracket = (knockout.data ?? []).filter((m) => m.competition_id === c.id && m.stage);
    return {
      id: c.id,
      label: repeated(c.name) ? `${c.name} ${c.season}` : c.name,
      content: (
        <Tabs
          key={c.id}
          tabs={[
            { id: "jogos", label: "Jogos", content: games.length ? games.map((m) => <MatchCard key={m.id} match={m} />) : <EmptyState title="Nenhum jogo cadastrado" text="Os jogos aparecem aqui." /> },
            { id: "atletas", label: "Atletas", content: <AthleteList athletes={squad} /> },
            { id: "artilheiros", label: "Artilheiros", content: <Scorers athletes={squad} /> },
            { id: "destaques", label: "Destaques", content: <Leaders athletes={squad} /> },
            ...(rows.some((r) => (r.played ?? 0) > 0) ? [{ id: "tabela", label: "Tabela", content: <StandingsTable rows={rows} /> }] : []),
            ...(bracket.length ? [{ id: "mata-mata", label: "Mata-mata", content: <Knockout matches={bracket} /> }] : []),
          ]}
        />
      ),
    };
  });

  return (
    <>
      <PageTitle>Campeonatos</PageTitle>
      {tabs.length ? <Tabs tabs={tabs} /> : <EmptyState title="Nenhum campeonato" text="Cadastre um campeonato no painel." />}
    </>
  );
}
