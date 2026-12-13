import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/types/database";

type Client = SupabaseClient<Database>;

export const matchSummary = `*,
  home:teams!matches_home_team_id_fkey(id, name, short_name, is_own_club, crest_url),
  away:teams!matches_away_team_id_fkey(id, name, short_name, is_own_club, crest_url),
  venue:venues(name, address, latitude, longitude, maps_url),
  competition:competitions(name, season, half_minutes, logo_url)` as const;

export async function getOwnTeam(db: Client) {
  const { data, error } = await db.from("teams").select("*").eq("is_own_club", true).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getClubMatches(db: Client, teamId: string) {
  const { data, error } = await db
    .from("matches")
    .select(matchSummary)
    .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
    .order("kickoff_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

export type MatchSummary = Awaited<ReturnType<typeof getClubMatches>>[number];

/** Torneios em que o clube está inscrito (um por nome; campeão em destaque e primeiro). */
export async function getTournaments(db: Client, teamId: string) {
  const { data, error } = await db
    .from("competition_teams")
    .select("competition:competitions!inner(name, season, logo_url, is_champion)")
    .eq("team_id", teamId);
  if (error) throw error;
  const byName = new Map<string, { name: string; logo: string | null; champion: boolean }>();
  for (const { competition: c } of [...data].sort((a, b) => b.competition.season - a.competition.season)) {
    const found = byName.get(c.name);
    byName.set(c.name, {
      name: c.name,
      logo: found?.logo ?? c.logo_url,
      champion: (found?.champion ?? false) || c.is_champion,
    });
  }
  return [...byName.values()].sort((a, b) => Number(b.champion) - Number(a.champion) || a.name.localeCompare(b.name));
}

export type Tournament = Awaited<ReturnType<typeof getTournaments>>[number];

/** Tudo que a central do jogo mostra. Usado no servidor e nas atualizações ao vivo. */
export async function getMatchData(db: Client, id: string) {
  const { data: match, error } = await db.from("matches").select(matchSummary).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!match) return null;

  const teamIds = [match.home_team_id, match.away_team_id];
  const [events, lineups, stats, momentum, players, absences, h2h, media] = await Promise.all([
    db.from("match_events").select("*").eq("match_id", id).order("created_at"),
    db.from("match_lineups").select("*").eq("match_id", id),
    db.from("match_stats").select("*").eq("match_id", id),
    db.from("match_momentum").select("*").eq("match_id", id).order("half").order("bucket_start"),
    db.from("players").select("*").in("team_id", teamIds).order("shirt_number"),
    db.from("player_absences").select("*, player:players!inner(team_id)").in("player.team_id", teamIds),
    db.rpc("get_head_to_head", { p_team_a: match.home_team_id, p_team_b: match.away_team_id, p_limit: 50 }),
    db.from("media").select("*").eq("match_id", id).order("sort_order"),
  ]);
  const failed = [events, lineups, stats, momentum, players, absences, h2h, media].find((r) => r.error);
  if (failed?.error) throw failed.error;

  // Cada campeonato tem o seu elenco: quem não está inscrito sai das listas de escolha
  const enrolled = match.competition_id
    ? await db.from("competition_players").select("player_id, player:players!inner(team_id)").eq("competition_id", match.competition_id)
    : null;
  if (enrolled?.error) throw enrolled.error;
  const ids = new Set(enrolled?.data?.map((r) => r.player_id));
  const teams = new Set(enrolled?.data?.map((r) => r.player.team_id));

  const day = match.kickoff_at.slice(0, 10);
  return {
    match,
    events: events.data ?? [],
    lineups: lineups.data ?? [],
    stats: stats.data ?? [],
    momentum: momentum.data ?? [],
    players: (players.data ?? []).map((p) => (teams.has(p.team_id) && !ids.has(p.id) ? { ...p, active: false } : p)),
    absences: (absences.data ?? []).filter((a) => a.starts_on <= day && (!a.ends_on || a.ends_on >= day)),
    h2h: ((h2h.data ?? []) as Tables<"matches">[]).filter((m) => m.id !== id),
    media: media.data ?? [],
  };
}

export type MatchData = NonNullable<Awaited<ReturnType<typeof getMatchData>>>;

/** Ordem cronológica da linha do tempo, mesmo com lances lançados fora de ordem. */
export function sortEvents(events: Tables<"match_events">[]) {
  const order = ["pre_jogo", "primeiro_tempo", "intervalo", "segundo_tempo", "acrescimos", "penaltis", "encerrado"];
  const period = (p: string | null) => {
    const i = order.indexOf(p === "acrescimos" ? "segundo_tempo" : (p ?? "pre_jogo"));
    return i;
  };
  return [...events].sort(
    (a, b) =>
      period(a.period) - period(b.period) ||
      (a.minute ?? 0) - (b.minute ?? 0) ||
      (a.stoppage_minute ?? 0) - (b.stoppage_minute ?? 0) ||
      a.created_at.localeCompare(b.created_at),
  );
}
